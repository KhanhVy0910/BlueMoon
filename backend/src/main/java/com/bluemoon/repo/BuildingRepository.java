package com.bluemoon.repo;

import com.bluemoon.domain.Building;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BuildingRepository extends JpaRepository<Building, Long> {
    Optional<Building> findByCode(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Building> findAllByOrderByCodeAsc();
}
