package com.ferreteriaguillermo.recommendations;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ferreteriaguillermo.auth.UserRepository;
import com.ferreteriaguillermo.inventory.InventoryRepository;
import com.ferreteriaguillermo.products.Product;
import com.ferreteriaguillermo.products.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RecommendationServiceTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test void groqNoPuedeInventarIdsFueraDeCoComprasVerificadas() throws Exception {
        assertEquals(List.of(12L, 11L), RecommendationService.parseGroqIds(mapper,
                "{\"ids\":[999,12,12,11]}", Set.of(11L, 12L)));
    }

    @Test void groqPuedeDescartarTodosLosProductosNoRelacionados() throws Exception {
        assertEquals(List.of(), RecommendationService.parseGroqIds(mapper,
                "{\"ids\":[]}", Set.of(10L, 20L)));
    }

    @Test void noAceptaIdsNoNumericosNiRecomendacionesDeMasDeCuatro() throws Exception {
        assertEquals(List.of(1L, 2L, 3L, 4L), RecommendationService.parseGroqIds(mapper,
                "{\"ids\":[\"1\",1,2,3,4,5]}", Set.of(1L,2L,3L,4L,5L)));
    }

    @Test void admiteBloquesJsonEnRespuestaDeModelo() throws Exception {
        assertEquals(List.of(7L), RecommendationService.parseGroqIds(mapper,
                "```json\n{\"ids\":[7]}\n```", Set.of(7L)));
    }

    @Test void siNoHayVentasCompartidasNoSeInvocaLaIaNiSeRecomienda() {
        JdbcTemplate db = mock(JdbcTemplate.class);
        UserRepository users = mock(UserRepository.class);
        ProductRepository products = mock(ProductRepository.class);
        InventoryRepository inventory = mock(InventoryRepository.class);
        Product source = new Product();
        source.id = 8L;
        source.active = true;
        when(products.findById(8L)).thenReturn(Optional.of(source));
        when(db.queryForList(anyString(), any(Object[].class))).thenReturn(List.of());

        var service = new RecommendationService(db, users, products, inventory, mapper,
                "clave-de-prueba", "openai/gpt-oss-20b");
        assertEquals(List.of(), service.alsoBought(8L, null));
    }
}
