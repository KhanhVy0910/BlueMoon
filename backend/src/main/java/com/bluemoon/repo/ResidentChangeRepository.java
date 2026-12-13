package com.bluemoon.repo;

import com.bluemoon.domain.ResidentChange;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResidentChangeRepository extends JpaRepository<ResidentChange, Long> {
    List<ResidentChange> findByResidentIdOrderByChangeDateDesc(Long residentId);
    List<ResidentChange> findAllByOrderByChangeDateDesc();
}
