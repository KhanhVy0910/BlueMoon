package com.bluemoon.repo;

import com.bluemoon.domain.Household;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HouseholdRepository extends JpaRepository<Household, Long> {
    Optional<Household> findByHouseholdCode(String householdCode);
    Optional<Household> findByApartmentIdAndStatus(Long apartmentId, String status);
    List<Household> findByApartmentId(Long apartmentId);
    List<Household> findAllByOrderByIdDesc();
}
