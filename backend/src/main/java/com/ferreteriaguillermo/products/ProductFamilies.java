package com.ferreteriaguillermo.products;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Product type, deliberately narrower than the shop category. */
public final class ProductFamilies {
    public record Family(String id,String name) {}
    private static final String[][] TYPES={
        {"lijas","Lijas","lijas?"},{"pinturas","Pinturas","pinturas?|esmaltes?|latex|aerosol|spray"},
        {"cintas","Cintas","cintas?|masking"},{"interruptores","Interruptores","interruptor(?:es)?"},
        {"tomacorrientes","Tomacorrientes","tomacorrientes?"},{"enchufes","Enchufes","enchufes?"},
        {"guantes","Guantes","guantes?"},{"cerraduras","Cerraduras","cerraduras?|chapas?"},
        {"preservantes","Preservantes","preservantes?"},{"pegamentos","Pegamentos","pegamentos?|adhesivos?"},
        {"llaves-paso","Llaves de paso","llave de paso|valvulas?"},{"canos","Caños","canos?|grifos?"},
        {"uniones","Uniones","uniones?|union"},{"abasto","Tubos de abasto","abasto"},
        {"cajas-electricas","Cajas eléctricas","caja rectangular|cajas? electricas?"},
        {"hisopos","Hisopos","hisopos?"},{"taladros","Taladros","taladros?"},
        {"martillos","Martillos","martillos?"},{"brocas","Brocas","brocas?"},
        {"tornillos","Tornillos","tornillos?"},{"clavos","Clavos","clavos?"},
        {"tubos","Tubos","tubos?|tuberias?"},{"codos","Codos","codos?"},
        {"discos","Discos","discos?"},{"alicates","Alicates","alicates?"},
        {"destornilladores","Destornilladores","destornillador(?:es)?"},{"cementos","Cemento","cementos?"},
        {"ladrillos","Ladrillos","ladrillos?"},{"yesos","Yeso","yesos?"},
        {"escobas","Escobas","escobas?"},{"recogedores","Recogedores","recogedor(?:es)?"},
        {"trapeadores","Trapeadores","trapeador(?:es)?|mopas?"}
    };
    private ProductFamilies(){}
    public static String normalize(String text){return Normalizer.normalize(text==null?"":text,Normalizer.Form.NFD).replaceAll("\\p{M}","").toLowerCase(Locale.ROOT).trim();}
    public static Family of(String name){
        String normalized=normalize(name);
        for(String[] type:TYPES)if(Pattern.compile("\\b(?:"+type[2]+")\\b").matcher(normalized).find())return new Family(type[0],type[1]);
        return new Family("otro-"+normalized.replaceAll("[^a-z0-9]+","-"),name==null?"Artículo":name);
    }
    public static boolean same(Product a,Product b){return of(a.name).id().equals(of(b.name).id());}
}
