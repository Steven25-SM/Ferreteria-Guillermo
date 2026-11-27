package com.ferreteriaguillermo.orders;
import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;

/** El plazo para comunicar el pago NO reserva ni afecta el inventario. */
@Component public class ReservationExpiryJob {
    private final JdbcTemplate jdbc;
    ReservationExpiryJob(JdbcTemplate jdbc){this.jdbc=jdbc;}
    @Scheduled(fixedDelay=30000)
    @Transactional public void expire(){
        jdbc.update("""
            UPDATE orders SET status='EXPIRED', payment_status='EXPIRED'
            WHERE status='PENDING_PAYMENT' AND expires_at < NOW()
            """);
    }
}
