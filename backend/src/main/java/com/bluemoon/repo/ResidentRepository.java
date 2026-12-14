package com.bluemoon.repo;

import com.bluemoon.domain.Resident;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResidentRepository extends JpaRepository<Resident, Long> {
    Optional<Resident> findByResidentCode(String residentCode);
    Optional<Resident> findByUserId(Long userId);
    List<Resident> findByHouseholdId(Long householdId);
    List<Resident> findAllByOrderByFullNameAsc();
    boolean existsByIdNumber(String idNumber);
    Optional<Resident> findByIdNumber(String idNumber);
    List<Resident> findByUserIdIsNullOrderByFullNameAsc();
}
