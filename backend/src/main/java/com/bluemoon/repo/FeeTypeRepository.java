package com.bluemoon.repo;

import com.bluemoon.domain.FeeType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FeeTypeRepository extends JpaRepository<FeeType, Long> {
    Optional<FeeType> findByCode(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<FeeType> findByIsActiveTrue();
    List<FeeType> findAllByOrderByCodeAsc();
}
