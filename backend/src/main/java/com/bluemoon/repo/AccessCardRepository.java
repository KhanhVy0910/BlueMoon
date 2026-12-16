package com.bluemoon.repo;

import com.bluemoon.domain.AccessCard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AccessCardRepository extends JpaRepository<AccessCard, Long> {
    Optional<AccessCard> findByCardCode(String cardCode);
    Optional<AccessCard> findByCardCodeIgnoreCase(String cardCode);
    boolean existsByCardCodeIgnoreCase(String cardCode);
    List<AccessCard> findAllByOrderByCardCodeAsc();
    Optional<AccessCard> findFirstByCardTypeAndStatusOrderByCardCodeAsc(String cardType, String status);
}
