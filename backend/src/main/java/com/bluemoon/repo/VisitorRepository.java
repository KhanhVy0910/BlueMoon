package com.bluemoon.repo;

import com.bluemoon.domain.Visitor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VisitorRepository extends JpaRepository<Visitor, Long> {
    List<Visitor> findAllByOrderByExpectedAtDesc();
    List<Visitor> findByApartmentIdOrderByExpectedAtDesc(Long apartmentId);
}
