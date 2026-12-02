package com.ferreteriaguillermo.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ferreteriaguillermo.auth.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

/** Opt-in sample data for a separate local database. Never resets existing accounts or stock. */
@Component
@Profile("local-demo")
public class LocalDemoData implements CommandLineRunner {
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final ObjectMapper mapper;
    private final String password;
    private final String secondPassword;
    public LocalDemoData(JdbcTemplate jdbc, UserRepository users, PasswordEncoder encoder, ObjectMapper mapper,
            @Value("${DEMO_CUSTOMER_PASSWORD:}") String password,
            @Value("${DEMO_SECOND_CUSTOMER_PASSWORD:}") String secondPassword) {
        this.jdbc=jdbc; this.users=users; this.encoder=encoder; this.mapper=mapper;
        this.password=password; this.secondPassword=secondPassword;
    }
    public record Sample(String name, String category, BigDecimal price, String image, String description) {}

    @Override @Transactional public void run(String... args) throws Exception {
        String database = jdbc.queryForObject("select current_database()", String.class);
        if (database == null || !database.endsWith("_local"))
            throw new IllegalStateException("El perfil local-demo requiere una base separada cuyo nombre termine en _local.");
        createCustomer("Cliente de prueba", "cliente@guillermo.test", password, "900000001");
        createCustomer("Segundo cliente", "cliente2@guillermo.test", secondPassword, "900000002");
        List<Sample> samples;
        try (var input = new ClassPathResource("local-demo/catalog.json").getInputStream()) {
            samples = mapper.readValue(input, mapper.getTypeFactory().constructCollectionType(List.class, Sample.class));
        }
        for (int n=0; n<samples.size(); n++) {
            Sample sample=samples.get(n);
            String sku=String.format("DEMO-%04d",n+1);
            jdbc.update("INSERT INTO categories(name) VALUES (?) ON CONFLICT (name) DO NOTHING", sample.category());
            Long category=jdbc.queryForObject("SELECT id FROM categories WHERE name=?",Long.class,sample.category());
            int inserted=jdbc.update("INSERT INTO products(name,sku,description,category_id,price,image_url,active) VALUES (?,?,?,?,?,?,TRUE) ON CONFLICT (sku) DO NOTHING",
                    sample.name(), sku, sample.description(), category, sample.price(), "/images/products/"+sample.image());
            if (inserted==0) continue;
            Long id=jdbc.queryForObject("SELECT id FROM products WHERE sku=?",Long.class,sku);
            jdbc.update("INSERT INTO inventory(product_id,quantity,minimum_stock) VALUES (?,20,5)",id);
            jdbc.update("INSERT INTO stock_movements(product_id,type,quantity,reason,stock_before,stock_after,source_type) VALUES (?,'IN',20,'Existencias de ejemplo: entorno local',0,20,'LOCAL_DEMO')",id);
            jdbc.update("INSERT INTO product_ai_attributes(product_id,tags) VALUES (?,?)",id,sample.category()+", "+sample.name());
        }
    }
    private void createCustomer(String name,String email,String password,String phone) {
        if (users.findByEmailIgnoreCase(email).isPresent()) return;
        if (password.length()<12) throw new IllegalStateException("Define las contraseñas de clientes de prueba con al menos 12 caracteres.");
        User user=new User(); user.name=name; user.email=email; user.phone=phone;
        user.role="CUSTOMER"; user.passwordHash=encoder.encode(password); users.save(user);
    }
}
