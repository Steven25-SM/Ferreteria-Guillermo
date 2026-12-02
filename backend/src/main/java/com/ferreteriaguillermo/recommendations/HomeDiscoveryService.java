package com.ferreteriaguillermo.recommendations;

import com.ferreteriaguillermo.products.*;
import com.ferreteriaguillermo.inventory.InventoryRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.stream.Collectors;

/** Home discovery does not require a purchase or an external AI key. Co-purchase sections stay separate. */
@Service
public class HomeDiscoveryService {
    private final ProductRepository products;private final InventoryRepository inventory;private final JdbcTemplate db;
    public HomeDiscoveryService(ProductRepository products,InventoryRepository inventory,JdbcTemplate db){this.products=products;this.inventory=inventory;this.db=db;}
    public record Item(Product product,String reason){}
    public record Result(boolean personalized,String description,List<Item> items){}
    public Result discover(Long userId){
        List<Product> all=products.findAllByOrderByIdDesc();
        Map<Long,Product> byId=all.stream().collect(Collectors.toMap(p->p.id,p->p));
        Map<Long,Integer> quantities=inventory.findAll().stream().collect(Collectors.toMap(i->i.productId,i->i.quantity));
        Set<Long> hidden=new HashSet<>();Map<String,Double> interests=new HashMap<>();Map<String,String> reasons=new HashMap<>();
        if(userId!=null){
            hidden.addAll(db.queryForList("SELECT DISTINCT product_id FROM recommendation_feedback WHERE user_id=? AND action='DISMISS' AND created_at>NOW()-INTERVAL '90 days'",Long.class,userId));
            var events=db.queryForList("SELECT product_id,event_type,search_query FROM customer_interactions WHERE user_id=? AND created_at>NOW()-INTERVAL '90 days' ORDER BY created_at DESC,id DESC LIMIT 80",userId);
            int n=0;
            for(var event:events){
                String type=(String)event.get("event_type");double weight=switch(type){case "CART_ADD"->6;case "CART_REMOVE"->-6;case "VIEW"->3;case "SEARCH"->4;default->1;};weight*=Math.pow(0.96,n++);
                Set<String> families=new HashSet<>();
                if(event.get("product_id") instanceof Number number){Product p=byId.get(number.longValue());if(p!=null)families.add(ProductFamilies.of(p.name).id());}
                if("SEARCH".equals(type)){
                    String query=ProductFamilies.normalize((String)event.get("search_query"));
                    if(query.length()>1)all.stream().filter(p->ProductFamilies.normalize(p.name).contains(query)).forEach(p->families.add(ProductFamilies.of(p.name).id()));
                }
                for(String family:families){interests.merge(family,weight,Double::sum);if(weight>0)reasons.putIfAbsent(family,"SEARCH".equals(type)?"Según tus búsquedas":"CART_ADD".equals(type)?"Relacionado con tu carrito":"Por los productos que consultaste");}
            }
            var bought=db.queryForList("SELECT DISTINCT oi.product_id FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.user_id=? AND o.status IN ('PAID','COMPLETED','DELIVERED')",Long.class,userId);
            for(Long id:bought){Product p=byId.get(id);if(p!=null){String family=ProductFamilies.of(p.name).id();interests.merge(family,2.0,Double::sum);reasons.putIfAbsent(family,"Del mismo tipo que tus compras");}}
        }
        List<Product> eligible=all.stream().filter(p->p.active&&quantities.getOrDefault(p.id,0)>3&&!hidden.contains(p.id)).toList();
        List<Product> personalized=eligible.stream().filter(p->interests.getOrDefault(ProductFamilies.of(p.name).id(),0.0)>0)
            .sorted(Comparator.<Product>comparingDouble(p->interests.getOrDefault(ProductFamilies.of(p.name).id(),0.0)).reversed().thenComparing(p->p.id,Comparator.reverseOrder())).limit(8).toList();
        if(!personalized.isEmpty())return new Result(true,"Opciones del mismo tipo que consultaste, buscaste o agregaste al carrito. Solo mostramos productos disponibles.",personalized.stream().map(p->new Item(p,reasons.get(ProductFamilies.of(p.name).id()))).toList());
        // A diverse starting selection; never label an unsold item as a best seller.
        List<Product> selected=new ArrayList<>();Set<String> families=new HashSet<>();Map<Long,Integer> categories=new HashMap<>();
        for(Product p:eligible){String family=ProductFamilies.of(p.name).id();if(families.contains(family)||categories.getOrDefault(p.category.id,0)>=2)continue;selected.add(p);families.add(family);categories.merge(p.category.id,1,Integer::sum);if(selected.size()==8)break;}
        if(selected.size()<8)for(Product p:eligible){if(selected.size()==8)break;if(selected.contains(p))continue;String family=ProductFamilies.of(p.name).id();if(families.add(family))selected.add(p);}
        return new Result(false,"Descubre opciones disponibles del catálogo. Al consultar productos o buscar, ajustaremos esta selección a tus intereses.",selected.stream().map(p->new Item(p,"Disponible para tus proyectos")).toList());
    }
}
