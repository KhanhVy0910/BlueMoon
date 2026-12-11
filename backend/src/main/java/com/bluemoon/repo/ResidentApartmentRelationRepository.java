package com.bluemoon.repo;

import com.bluemoon.domain.ResidentApartmentRelation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResidentApartmentRelationRepository extends JpaRepository<ResidentApartmentRelation, Long> {
    List<ResidentApartmentRelation> findByResidentIdOrderByIdDesc(Long residentId);
    List<ResidentApartmentRelation> findByApartmentId(Long apartmentId);
    List<ResidentApartmentRelation> findByResidentIdAndStatus(Long residentId, String status);
    List<ResidentApartmentRelation> findAllByOrderByIdDesc();
}
