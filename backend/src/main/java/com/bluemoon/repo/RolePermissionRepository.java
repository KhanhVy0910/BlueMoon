package com.bluemoon.repo;

import com.bluemoon.domain.RolePermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RolePermissionRepository extends JpaRepository<RolePermission, Long> {
    List<RolePermission> findByRoleCodeOrderByModule(String roleCode);
    Optional<RolePermission> findByRoleCodeAndModule(String roleCode, String module);
}
