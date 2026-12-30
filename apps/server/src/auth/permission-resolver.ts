import { db } from "../../prisma/prisma.js";
import { ALL_PERMISSION_KEYS, type PermissionKey } from "@skerp/types";

export type UserPermissionContext = {
  userId: string;
  sessionVersion: number;
  roleId: string;
  roleName: string;
  isSystemRole: boolean;
  permissions: Set<string>;
  branchScope: "ALL" | "ASSIGNED";
  branchIds: string[];
};

/**
 * Resolve a user's full permission set in a single round-trip.
 *
 *   permissions = (role's RolePermission grants ∪ UserPermission GRANTs)
 *                 minus UserPermission DENYs
 *
 * If the role is a system role (i.e. Admin), short-circuit to "every
 * permission" — that's how the legacy ROLES.ADMIN bypass is replaced.
 */
export const resolvePermissions = async (
  userId: string,
): Promise<UserPermissionContext | null> => {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      sessionVersion: true,
      roleId: true,
      status: true,
      branchScope: true,
      branchId: true,
      role: {
        select: {
          id: true,
          name: true,
          isSystem: true,
          rolePermissions: {
            select: { permission: { select: { key: true } } },
          },
        },
      },
      userPermissions: {
        select: {
          effect: true,
          permission: { select: { key: true } },
        },
      },
      userBranches: { select: { branchId: true } },
    },
  });

  // A deactivated user keeps a valid token (and can refresh it), so this is
  // where access actually stops: no context means every request gets a 401.
  if (!user || !user.status || !user.role) return null;

  let permissions: Set<string>;
  if (user.role.isSystem) {
    permissions = new Set(ALL_PERMISSION_KEYS);
  } else {
    permissions = new Set(
      user.role.rolePermissions.map((r) => r.permission.key),
    );
    for (const up of user.userPermissions) {
      if (up.effect === "GRANT") permissions.add(up.permission.key);
      else permissions.delete(up.permission.key);
    }
  }

  const branchIds =
    user.branchScope === "ALL"
      ? []
      : user.userBranches.length
        ? user.userBranches.map((b) => b.branchId)
        : user.branchId
          ? [user.branchId]
          : [];

  return {
    userId: user.id,
    sessionVersion: user.sessionVersion,
    roleId: user.role.id,
    roleName: user.role.name,
    isSystemRole: user.role.isSystem,
    permissions,
    branchScope: user.branchScope,
    branchIds,
  };
};

/**
 * Convenience type-safe check. Accepts any PermissionKey from the registry.
 */
export const hasPermission = (
  ctx: UserPermissionContext,
  key: PermissionKey,
): boolean => ctx.permissions.has(key);
