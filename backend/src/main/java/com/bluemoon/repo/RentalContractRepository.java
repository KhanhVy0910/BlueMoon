package com.bluemoon.repo;

import com.bluemoon.domain.RentalContract;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RentalContractRepository extends JpaRepository<RentalContract, Long> {
    List<RentalContract> findByApartmentIdOrderByStartDateDesc(Long apartmentId);
    List<RentalContract> findByResidentIdOrderByStartDateDesc(Long residentId);
    boolean existsByApartmentIdAndResidentIdAndStatus(Long apartmentId, Long residentId, String status);
}
