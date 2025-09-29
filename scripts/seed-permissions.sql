-- Enable UUID extension and use gen_random_uuid() for PostgreSQL compatibility
-- Enable UUID extension for PostgreSQL
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Fixed INSERT statement to exclude id column and let database auto-generate UUIDs
-- Removed ON CONFLICT clause since permissions table has no unique constraint on (resource, action, scope)
-- Updated seed script to use UUIDs instead of custom IDs for Drizzle compatibility
-- Create default permissions for RBAS system
INSERT INTO permissions (id, resource, action, scope, description, created_at) VALUES
  (gen_random_uuid(), 'users', 'create', 'organization', 'Create users within organization', NOW()),
  (gen_random_uuid(), 'users', 'read', 'organization', 'View users within organization', NOW()),
  (gen_random_uuid(), 'users', 'update', 'organization', 'Update users within organization', NOW()),
  (gen_random_uuid(), 'users', 'delete', 'organization', 'Delete users within organization', NOW()),
  
  (gen_random_uuid(), 'roles', 'create', 'organization', 'Create roles within organization', NOW()),
  (gen_random_uuid(), 'roles', 'read', 'organization', 'View roles within organization', NOW()),
  (gen_random_uuid(), 'roles', 'update', 'organization', 'Update roles within organization', NOW()),
  (gen_random_uuid(), 'roles', 'delete', 'organization', 'Delete roles within organization', NOW()),
  
  (gen_random_uuid(), 'organization', 'read', 'own', 'View own organization details', NOW()),
  (gen_random_uuid(), 'organization', 'update', 'own', 'Update own organization settings', NOW()),
  (gen_random_uuid(), 'organization', 'delete', 'own', 'Delete own organization', NOW()),
  
  (gen_random_uuid(), 'profile', 'read', 'own', 'View own profile', NOW()),
  (gen_random_uuid(), 'profile', 'update', 'own', 'Update own profile', NOW());

-- Seed SuperAdmin and Admin roles
INSERT INTO roles (id, name, description, organization_id, is_system_role, created_at, updated_at)
VALUES
  (gen_random_uuid(), 'SuperAdmin', 'Can manage all organizations and users', NULL, true, NOW(), NOW()),
  (gen_random_uuid(), 'Admin', 'Can manage users and roles within their organization', NULL, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;
