package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "role_permissions")
public class RolePermission extends BaseEntity {
    @Column(name = "role_code", nullable = false)
    public String roleCode;
    @Column(nullable = false)
    public String module;
    @Column(name = "can_view", nullable = false)
    public boolean canView;
    @Column(name = "can_create", nullable = false)
    public boolean canCreate;
    @Column(name = "can_edit", nullable = false)
    public boolean canEdit;
    @Column(name = "can_delete", nullable = false)
    public boolean canDelete;
    @Column(name = "can_approve", nullable = false)
    public boolean canApprove;
}
