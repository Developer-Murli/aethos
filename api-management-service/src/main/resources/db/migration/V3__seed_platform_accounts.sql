# platform admin user data seed
# PLATFORM ADMIN'S PASSWORD : platformadmin123
INSERT INTO management_users (
 organization_id, role_id, username, password_hash, enabled, created_at, updated_at
)
select NULL , roles.id, 'platform_admin',
       '$2y$10$E/Qaay/8upXkzOQivswrx.i9qy/DkCljpmBCfZZpLIDCo.SZnNybO',
       TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
from roles where roles.name = 'PLATFORM_ADMIN';

# gateway service data seed
# GATEWAY SERVICE'S PASSWORD :

INSERT INTO management_users (
 organization_id, role_id, username, password_hash, enabled, created_at, updated_at
)
select NULL, roles.id, 'gateway_service',
       '$2y$10$kgkpKYK3zLNzLV54ObZbee68JvjRjy79J6kATSfD0grUXKDd6jxOO',
       TRUE, current_timestamp, current_timestamp

    from roles where roles.name = 'GATEWAY_SERVICE'