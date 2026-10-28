package com.bluemoon.repo;

import com.bluemoon.domain.Facility;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FacilityRepository extends JpaRepository<Facility, Long> {
    List<Facility> findByBuildingId(Long buildingId);
    boolean existsByCodeIgnoreCase(String code);
}
