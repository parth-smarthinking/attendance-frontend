"use client";

/** Groups an admin makes of their own employees (GET/POST/PATCH/DELETE /groups, PUT /groups/:id/members). */

import { adminApi as api } from "./session";

export interface GroupRow {
  id: string;
  name: string;
  description: string | null;
  memberCount: number;
  owner: { id: string; fullName: string; employeeCode: string };
}

export interface GroupMember {
  id: string;
  employeeCode: string;
  fullName: string;
  status: "ACTIVE" | "INACTIVE";
  designation: string | null;
}

interface GroupDto {
  id: string;
  name: string;
  description: string | null;
  member_count: number;
  owner: { id: string; full_name: string; employee_code: string };
}
interface GroupDetailDto extends GroupDto {
  members: { id: string; employee_code: string; full_name: string; status: "ACTIVE" | "INACTIVE"; designation: string | null }[];
}

const toRow = (g: GroupDto): GroupRow => ({
  id: g.id, name: g.name, description: g.description, memberCount: g.member_count,
  owner: { id: g.owner.id, fullName: g.owner.full_name, employeeCode: g.owner.employee_code },
});

/** An Admin gets their own groups; a Super Admin gets every admin's. */
export const listGroups = async () => (await api.all<GroupDto>("/groups")).map(toRow);

export async function getGroup(id: string) {
  const g = await api.get<GroupDetailDto>(`/groups/${id}`);
  return {
    ...toRow(g),
    members: g.members.map((m): GroupMember => ({ id: m.id, employeeCode: m.employee_code, fullName: m.full_name, status: m.status, designation: m.designation })),
  };
}

/** `owner_id`: Super Admin only, the admin the group belongs to. */
export const createGroup = async (body: { name: string; description?: string | null; owner_id?: string }) =>
  toRow(await api.post<GroupDto>("/groups", body));

export const updateGroup = async (id: string, body: { name?: string; description?: string | null }) =>
  toRow(await api.patch<GroupDto>(`/groups/${id}`, body));

/** Replaces the members; everyone must work under the group's admin. */
export const setGroupMembers = (id: string, userIds: string[]) => api.put(`/groups/${id}/members`, { user_ids: userIds });

/** Members are only ungrouped. */
export const deleteGroup = (id: string) => api.delete(`/groups/${id}`);
