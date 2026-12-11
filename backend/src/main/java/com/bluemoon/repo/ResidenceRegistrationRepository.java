package com.bluemoon.repo;

import com.bluemoon.domain.ResidenceRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResidenceRegistrationRepository extends JpaRepository<ResidenceRegistration, Long> {
    List<ResidenceRegistration> findByResidentIdOrderByStartDateDesc(Long residentId);
    List<ResidenceRegistration> findAllByOrderByStartDateDesc();
}
