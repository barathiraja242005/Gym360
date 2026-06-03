export enum Role {
  SUPER_ADMIN = 'super_admin',
  OWNER = 'owner',
  MANAGER = 'manager',
  TRAINER = 'trainer',
  MEMBER = 'member',
}

export const ROLE_HIERARCHY: Record<Role, number> = {
  [Role.SUPER_ADMIN]: 5,
  [Role.OWNER]: 4,
  [Role.MANAGER]: 3,
  [Role.TRAINER]: 2,
  [Role.MEMBER]: 1,
};
