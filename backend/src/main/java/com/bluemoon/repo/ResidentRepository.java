package com.bluemoon.repo;

import com.bluemoon.domain.Resident;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResidentRepository extends JpaRepository<Resident, Long> {
    Optional<Resident> findByCode(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Resident> findByApartmentId(Long apartmentId);
    Optional<Resident> findByEmailIgnoreCase(String email);
    long countByStatus(String status);
    long countByApartmentIdAndStatus(Long apartmentId, String status);
}
