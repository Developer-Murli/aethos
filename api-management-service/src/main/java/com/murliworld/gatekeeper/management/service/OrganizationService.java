package com.murliworld.gatekeeper.management.service;

import com.murliworld.gatekeeper.management.dto.requestDto.OrganizationRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.OrganizationStatusRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.TenantAdminRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.TenantOrganizationRequest;
import com.murliworld.gatekeeper.management.dto.responseDto.OrganizationResponse;
import com.murliworld.gatekeeper.management.dto.responseDto.TenantAdminResponse;
import com.murliworld.gatekeeper.management.entity.ManagementUser;
import com.murliworld.gatekeeper.management.entity.Organization;
import com.murliworld.gatekeeper.management.entity.OrganizationStatus;
import com.murliworld.gatekeeper.management.entity.Role;
import com.murliworld.gatekeeper.management.event.GatewayConfigurationEventService;
import com.murliworld.gatekeeper.management.exception.ApiException;
import com.murliworld.gatekeeper.management.repository.ManagementUserRepository;
import com.murliworld.gatekeeper.management.repository.OrganizationRepository;
import com.murliworld.gatekeeper.management.repository.RoleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class OrganizationService {

    private final OrganizationRepository organizationRepository;
    private final ManagementUserRepository managementUserRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final TenantContext tenantContext;
    private final AuditService auditService;
    private final GatewayConfigurationEventService configurationEventService;

    public OrganizationService(OrganizationRepository organizationRepository,
                               ManagementUserRepository managementUserRepository,
                               RoleRepository roleRepository,
                               PasswordEncoder passwordEncoder,
                               TenantContext tenantContext,
                               AuditService auditService,
                               GatewayConfigurationEventService configurationEventService){
        this.organizationRepository=organizationRepository;
        this.managementUserRepository = managementUserRepository;
        this.roleRepository=roleRepository;
        this.passwordEncoder=passwordEncoder;
        this.tenantContext=tenantContext;
        this.auditService=auditService;
        this.configurationEventService = configurationEventService;
    }

    //Organization --> CRUD

    //Create
    @Transactional()
    public OrganizationResponse create( OrganizationRequest organizationRequest){
        long startedAt = System.nanoTime();
        checkUnique(organizationRequest.getName(), organizationRequest.getSlug(), null);
        Organization organization=new Organization();
        organization.setName(organizationRequest.getName());
        organization.setSlug(organizationRequest.getSlug());
        organization.setStatus(OrganizationStatus.PENDING);
        organization.setCreatedAt(LocalDateTime.now());
        organization.setUpdatedAt(LocalDateTime.now());

        organizationRepository.save(organization);

        //audit
        auditService.record(organization, "CREATE_ORGANIZATION", "ORGANIZATION",
                organization.getId().toString(), startedAt, "Organization created at PENDING status");

        return OrganizationResponse.from(organization);

    }

    //Read ALL
    @Transactional(readOnly = true)
    public List<OrganizationResponse> findAll(){

        List<OrganizationResponse> response = new ArrayList<>();
//        for (Organization organization : organizationRepository.findAllByStatusNot(OrganizationStatus.DELETED)){
//            response.add(OrganizationResponse.from(organization));
//        }
//        return response;

        response = organizationRepository.findAllByStatusNot(OrganizationStatus.DELETED).stream()
                .map( organization ->
                        OrganizationResponse.from(organization)).toList();
        return response;

    }

    //Read One
    @Transactional(readOnly = true)
    public OrganizationResponse findById(Long id){
        return OrganizationResponse.from(getOrganization(id));
    }

    //Update

    // if we use @Transactional so that automatically call the save method
    @Transactional
    public OrganizationResponse update(Long id, OrganizationRequest request){

        long startedAt = System.nanoTime();
        Organization organization = getOrganization(id);
        checkUnique(request.getName(), request.getSlug(), id);
        organization.setName(request.getName());
        organization.setSlug(request.getSlug());
        organization.setUpdatedAt(LocalDateTime.now());

        auditService.record(organization, "UPDATE_ORGANIZATION", "ORGANIZATION",
                id.toString(), startedAt, "Organization name & slug updated" );

        // event publishing
        configurationEventService.publish("UPDATE_ORGANIZATION",
                organization.getId(), null, null);

        return OrganizationResponse.from(organization);

    }

    //Update one
    @Transactional
    public OrganizationResponse changeStatus(Long id, OrganizationStatusRequest request){
        long startAt = System.nanoTime();
        Organization organization = getOrganization(id);

        //we will nto allow to delete status in here we telling him to use another delete endpoint
        if(request.getStatus() == OrganizationStatus.DELETED){
          throw new ApiException(HttpStatus.BAD_REQUEST, "Use DELETE to soft delete an organization");
        }

        organization.setStatus(request.getStatus());
        organization.setUpdatedAt(LocalDateTime.now());
        //again no need to call save() method because @Transactional will do it for us.

        auditService.record(organization, "CHANGE_ORGANIZATION_STATUS",
                "ORGANIZATION", id.toString(), startAt, "Status changed to : "+ request.getStatus());

        // event publishing
        configurationEventService.publish("ORGANIZATION_"+ request.getStatus(),
                organization.getId(), null, null);

        return OrganizationResponse.from(organization);

    }

    // Delete one
    @Transactional
    public void delete(Long id){
        long startAt = System.nanoTime();
        Organization organization = getOrganization(id);
        organization.setStatus(OrganizationStatus.DELETED);
        organization.setDeletedAt(LocalDateTime.now());
        organization.setUpdatedAt(LocalDateTime.now());

        auditService.record(organization, "DELETE_ORGANIZATION",
                "ORGANIZATION", id.toString(), startAt, "Organization soft-deleted");

        //event publishing
        configurationEventService.publish("ORGANIZATION_DELETED",
                organization.getId(), null, null);

    }

    //Helpers

    private Organization getOrganization(Long id){
        return organizationRepository.findByIdAndStatusNot(id, OrganizationStatus.DELETED)
                .orElseThrow(()-> new ApiException(HttpStatus.NOT_FOUND, "Organization not found"));
    }

    private void checkUnique(String name, String slug, Long currentId){

        if(organizationRepository.existsByNameIgnoreCase(name)){
            Organization current = currentId == null ? null :
                    organizationRepository.findById(currentId).orElse(null);
            if(current == null || !current.getName().equalsIgnoreCase(name)){

                throw  new ApiException(HttpStatus.CONFLICT, "Organization name already exists");
            }
        }

        if(organizationRepository.existsBySlugIgnoreCase(slug)){
            Organization current = currentId == null ? null :
                    organizationRepository.findById(currentId).orElse(null);
            if(current == null || !current.getSlug().equalsIgnoreCase(slug)){
                throw new ApiException(HttpStatus.CONFLICT, "Organization slug already exits");
            }
        }


    }

    // CRUD --> Tenant Admins

    @Transactional
    public TenantAdminResponse createTenantAdmin(Long organizationId, TenantAdminRequest request){

        long startedAt = System.nanoTime();
        Organization organization= getOrganization(organizationId);

        if(managementUserRepository.findByOrganizationId(organizationId).isPresent()){
            throw new ApiException(HttpStatus.CONFLICT,
                    "This organization already have a tenant administrator");
        }

        if(managementUserRepository.existsByUsername(request.getUsername())){
            throw new ApiException(HttpStatus.CONFLICT,
                    "Username is already exists");
        }

        Role role = roleRepository.findByName("TENANT_ADMIN").orElseThrow(()->
                new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "TENANT_ADMIN role is missing"));

        ManagementUser managementUser= new ManagementUser();
        managementUser.setOrganization(organization);
        managementUser.setRole(role);
        managementUser.setUsername(request.getUsername());
        managementUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        managementUser.setEnabled(request.isEnabled());
        managementUser.setCreatedAt(LocalDateTime.now());
        managementUser.setUpdatedAt(LocalDateTime.now());
        managementUserRepository.save(managementUser);

        //audit
        auditService.record(organization, "CREATE_TENANT_ADMIN",
                "MANAGEMENT_USER", managementUser.getId().toString(),
                startedAt, "Tenant administrator created");

        return TenantAdminResponse.from(managementUser);

    }

    @Transactional(readOnly = true)
    public TenantAdminResponse getTenantAdmin(Long organizationId){

        return TenantAdminResponse.from(getTenantAdminEntity(organizationId));

    }

    @Transactional
    public TenantAdminResponse updateTenantAdmin(Long organizationId, TenantAdminRequest request){
        long startedAt = System.nanoTime();
        ManagementUser user = getTenantAdminEntity(organizationId);
        if(!user.getUsername().equals(request.getUsername())
            && managementUserRepository.existsByUsername(request.getUsername())){
            throw new ApiException(HttpStatus.CONFLICT, "Username already exits");
        }

        user.setUsername(request.getUsername());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setUpdatedAt(LocalDateTime.now());
        user.setEnabled(request.isEnabled());

        // audit
        auditService.record(user.getOrganization(), "UPDATE_TENANT_ADMIN",
                "MANAGEMENT_USER", user.getId().toString(), startedAt,
                "Tenant administrator updated");

        return TenantAdminResponse.from(user);
    }

    @Transactional
    public void deleteTenantAdmin(Long organizationId){
        long startedAt = System.nanoTime();
        ManagementUser user = getTenantAdminEntity(organizationId);

        //audit
        auditService.record(user.getOrganization(),"DELETE_TENANT_ADMIN",
                "MANAGEMENT_USER", user.getId().toString(), startedAt,
                "Tenant");

        // why tenant hard delete :
        // because one organization can have only one tenant there is one to one relation
        // so we there can not be many relation that contains records of tenant user with multiple status
        // in the same organization
        managementUserRepository.delete(user);
    }




    // Tenant service helper

    private ManagementUser getTenantAdminEntity(Long organizationId){
        getOrganization(organizationId);
        return managementUserRepository.findByOrganizationId(organizationId).orElseThrow(()->
                new ApiException(HttpStatus.NOT_FOUND, "Tenant Administrator not found"));
    }


    // Methods for Tenant Admin

    @Transactional(readOnly = true)
    public OrganizationResponse getOwnOrganization(){

        return OrganizationResponse.from(tenantContext.getOrganization());
    }

    @Transactional
    public OrganizationResponse updateOwnOrganization(TenantOrganizationRequest request){

        long startedAt = System.nanoTime();

        Organization organization= tenantContext.getOrganization();
        if(!organization.getName().equalsIgnoreCase(request.getName())
         && organizationRepository.existsByNameIgnoreCase(request.getName())){
           throw  new ApiException(HttpStatus.FORBIDDEN, "Organization name is already exists");
        }

        organization.setName(request.getName());
        organization.setUpdatedAt(LocalDateTime.now());

        //audit
        auditService.record(organization, "UPDATE_OWN_ORGANIZATION", "ORGANIZATION",
                organization.getId().toString(), startedAt, "Tenant updated its organization name");

        return OrganizationResponse.from(organization);

    }




}
