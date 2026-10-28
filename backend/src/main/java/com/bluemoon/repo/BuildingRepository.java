package com.bluemoon.repo;

import com.bluemoon.domain.Building;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BuildingRepository extends JpaRepository<Building, Long> {
    boolean existsByCodeIgnoreCase(String code);
    Optional<Building> findByCode(String code);
}
