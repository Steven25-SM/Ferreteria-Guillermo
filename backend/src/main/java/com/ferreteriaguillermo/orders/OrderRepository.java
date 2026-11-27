package com.ferreteriaguillermo.orders;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;
public interface OrderRepository extends JpaRepository<StoreOrder,Long> {
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select o from StoreOrder o where o.id=:id") Optional<StoreOrder> lockOrder(@Param("id")Long id);
}
