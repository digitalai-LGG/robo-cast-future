import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Escapes LIKE wildcards so an address such as john_doe@ matches only itself. */
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

const teamRoleSchema = z.enum(["admin", "editor", "sales_manager", "sales"]);

const inviteSchema = z.object({
  email: z.string().trim().email().max(255),
  fullName: z.string().trim().min(2).max(100),
  role: teamRoleSchema,
});

const assignmentSchema = z.object({
  enquiryId: z.string().uuid(),
  assignedTo: z.string().uuid().nullable(),
});

const updateMemberSchema = z.object({
  userId: z.string().uuid(),
  role: teamRoleSchema,
  active: z.boolean(),
  // Optional so an untouched name is never overwritten by a role or access
  // change; it is only written when the caller actually sends one.
  fullName: z.string().trim().min(2).max(120).optional(),
});

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!,
  );
}

type ActivityChanges = Record<string, { old: unknown; new: unknown }>;

/**
 * Team and lead-assignment changes run with the service role, so database
 * triggers cannot see who made them. Record them here with the verified
 * requester. Logging must never undo or block the change itself.
 */
async function recordActivity(entry: {
  actorId: string;
  action: "create" | "update" | "delete";
  tableName: string;
  recordId: string;
  recordLabel: string;
  changes: ActivityChanges;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: actor } = await supabaseAdmin
      .from("profiles")
      .select("email, full_name")
      .eq("id", entry.actorId)
      .maybeSingle();
    const { error } = await supabaseAdmin.from("admin_activity_log" as never).insert({
      actor_id: entry.actorId,
      actor_email: actor?.email ?? null,
      actor_name: actor?.full_name ?? null,
      action: entry.action,
      table_name: entry.tableName,
      record_id: entry.recordId,
      record_label: entry.recordLabel.slice(0, 200),
      changes: entry.changes,
    } as never);
    if (error) console.warn("Activity log entry was not recorded.", error.message);
  } catch (error) {
    console.warn("Activity log entry was not recorded.", error);
  }
}

async function requesterRole(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (error) throw error;
  return data?.map((item) => item.role) ?? [];
}

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => inviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const roles = await requesterRole(context.userId);
    const isAdmin = roles.includes("admin");
    const isSalesManager = roles.includes("sales_manager");
    if (!isAdmin && !(isSalesManager && data.role === "sales")) {
      throw new Error("You do not have permission to add this role.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.toLowerCase();

    // An earlier invite may have created the login but failed before the role was
    // saved. Reuse that account instead of failing with "already registered".
    const { data: existingProfile, error: existingError } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name")
      .ilike("email", escapeLike(email))
      .maybeSingle();
    if (existingError) throw existingError;

    let userId: string;
    let reused = false;
    if (existingProfile) {
      const { data: existingRoles, error: existingRoleError } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", existingProfile.id);
      if (existingRoleError) throw existingRoleError;
      if (existingRoles?.length) {
        throw new Error(
          `${email} is already a team member. Use "Resend invite" in the list to send a new code.`,
        );
      }
      userId = existingProfile.id;
      reused = true;
    } else {
      const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { full_name: data.fullName },
      });
      if (createError || !created.user) {
        const message = createError?.message ?? "Could not create team member.";
        throw new Error(
          /already.*registered|already exists/i.test(message)
            ? `${email} already has a login but no profile. Ask a developer to check the profiles table.`
            : message,
        );
      }
      userId = created.user.id;
    }

    const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
      id: userId,
      email,
      full_name: data.fullName,
      active: true,
    });
    if (profileError) {
      if (!reused) await supabaseAdmin.auth.admin.deleteUser(userId);
      throw profileError;
    }

    const { error: roleError } = await supabaseAdmin.from("user_roles").insert({
      user_id: userId,
      role: data.role,
    });
    if (roleError) {
      if (!reused) await supabaseAdmin.auth.admin.deleteUser(userId);
      throw roleError;
    }

    let otpError: unknown;
    try {
      const { sendAuthEmailForExistingUser } = await import("@/lib/auth-email.server");
      const delivery = await sendAuthEmailForExistingUser(email, "invite", data.fullName);
      if (!delivery.sent) {
        otpError = new Error(
          delivery.reason === "rate_limit"
            ? "an invitation was sent less than a minute ago"
            : "the account is not active",
        );
      }
    } catch (error) {
      otpError = error;
    }

    await recordActivity({
      actorId: context.userId,
      action: "create",
      tableName: "team",
      recordId: userId,
      recordLabel: `${data.fullName} <${email}>`,
      changes: {
        full_name: { old: existingProfile?.full_name ?? null, new: data.fullName },
        email: { old: null, new: email },
        role: { old: null, new: data.role },
      },
    });

    return {
      ok: true,
      userId,
      otpSent: !otpError,
      warning: otpError
        ? `Account created, but the invitation email was not sent: ${
            otpError instanceof Error ? otpError.message : String(otpError)
          }. Fix it, then use "Resend invite".`
        : null,
    };
  });

export const assignLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => assignmentSchema.parse(input))
  .handler(async ({ data, context }) => {
    const roles = await requesterRole(context.userId);
    if (!roles.includes("admin") && !roles.includes("sales_manager")) {
      throw new Error("Only an admin or sales manager can assign leads.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: previousLead } = await supabaseAdmin
      .from("enquiries")
      .select("assigned_to")
      .eq("id", data.enquiryId)
      .maybeSingle();
    if (data.assignedTo) {
      const [{ data: assignee }, { data: assigneeRoles }] = await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("id, email, full_name, active")
          .eq("id", data.assignedTo)
          .single(),
        supabaseAdmin.from("user_roles").select("role").eq("user_id", data.assignedTo),
      ]);
      if (!assignee?.active || !assigneeRoles?.some((item) => item.role === "sales")) {
        throw new Error("Select an active sales person.");
      }
    }

    const { data: lead, error } = await supabaseAdmin
      .from("enquiries")
      .update({ assigned_to: data.assignedTo })
      .eq("id", data.enquiryId)
      .select("id, name, company, email")
      .single();
    if (error) throw error;

    await supabaseAdmin.from("lead_activities").insert({
      enquiry_id: data.enquiryId,
      actor_id: context.userId,
      action: data.assignedTo ? "assigned" : "unassigned",
      details: { assigned_to: data.assignedTo },
    });

    const assigneeIds = [previousLead?.assigned_to, data.assignedTo].filter((id): id is string =>
      Boolean(id),
    );
    const { data: assigneeProfiles } = assigneeIds.length
      ? await supabaseAdmin.from("profiles").select("id, email, full_name").in("id", assigneeIds)
      : { data: [] };
    const personLabel = (id: string | null | undefined) => {
      if (!id) return null;
      const person = assigneeProfiles?.find((profile) => profile.id === id);
      return person?.full_name || person?.email || id;
    };
    if ((previousLead?.assigned_to ?? null) !== data.assignedTo) {
      await recordActivity({
        actorId: context.userId,
        action: "update",
        tableName: "enquiries",
        recordId: data.enquiryId,
        recordLabel: lead.company ? `${lead.name} (${lead.company})` : lead.name,
        changes: {
          assigned_to: {
            old: personLabel(previousLead?.assigned_to),
            new: personLabel(data.assignedTo),
          },
        },
      });
    }

    let notified = false;
    if (data.assignedTo && process.env["BREVO_API_KEY"]) {
      const [{ data: assignee }, { data: settings }] = await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("email, full_name")
          .eq("id", data.assignedTo)
          .single(),
        supabaseAdmin.from("site_settings").select("key, value"),
      ]);
      const config = Object.fromEntries((settings ?? []).map((item) => [item.key, item.value]));
      if (assignee?.email) {
        const siteUrl = (config["site_url"] || "").replace(/\/$/, "");
        const controlCentreUrl = siteUrl ? `${siteUrl}/admin?section=enquiries` : "";
        const logo = config["email_logo_url"]
          ? `<img src="${escapeHtml(config["email_logo_url"])}" width="145" alt="Modtech Machine" style="display:block;max-width:145px;height:auto;margin-bottom:10px"/>`
          : "";
        const leadName = escapeHtml(lead.name);
        const leadCompany = escapeHtml(lead.company ?? "");
        const leadEmail = escapeHtml(lead.email);
        const { getBrevoSender, sendBrevoEmail } = await import("@/lib/brevo.server");
        try {
          const senderName = config["sender_name"] || "Modtech Machine";
          const sender = await getBrevoSender(process.env["BREVO_API_KEY"]!, senderName);
          await sendBrevoEmail(process.env["BREVO_API_KEY"]!, {
            sender,
            replyTo: config["sender_email"]
              ? { email: config["sender_email"], name: senderName }
              : undefined,
            to: [{ email: assignee.email, name: assignee.full_name || assignee.email }],
            subject: `Lead assigned: ${lead.name}${lead.company ? ` (${lead.company})` : ""}`,
            htmlContent: `<!doctype html><html><body style="margin:0;background:#f4f6f6;font-family:Arial,sans-serif;color:#111a1d"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px"><tr><td align="center"><table role="presentation" width="100%" style="max-width:600px;background:#fff;border:1px solid #e2e8e6;border-radius:16px;overflow:hidden"><tr><td style="background:#0d1417;padding:26px 30px">${logo}<div style="font-size:22px;font-weight:bold;color:#fff">MOD<span style="color:#4DD091">TECH</span></div></td></tr><tr><td style="padding:30px"><div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#3ab77c">New lead assigned</div><h1 style="font-size:22px;margin:8px 0 18px">${leadName}</h1><p style="line-height:1.7;color:#43555a">${leadCompany ? `${leadCompany}<br/>` : ""}${leadEmail}</p><p style="line-height:1.7;color:#43555a">Review the enquiry, contact the client and record the next follow-up in the Modtech control centre.</p>${controlCentreUrl ? `<a href="${escapeHtml(controlCentreUrl)}" style="display:inline-block;margin-top:8px;background:#4DD091;color:#0d1417;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Open assigned lead</a>` : ""}</td></tr></table></td></tr></table></body></html>`,
          });
          notified = true;
        } catch (notificationError) {
          console.error("Lead assignment notification failed", notificationError);
        }
      }
    }

    return { ok: true, notified };
  });

export const updateTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => updateMemberSchema.parse(input))
  .handler(async ({ data, context }) => {
    const roles = await requesterRole(context.userId);
    const isAdmin = roles.includes("admin");
    const isSalesManager = roles.includes("sales_manager");
    if (!isAdmin && !(isSalesManager && data.role === "sales")) {
      throw new Error("You do not have permission to manage this member.");
    }
    if (data.userId === context.userId && !data.active) {
      throw new Error("You cannot deactivate your own account.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: currentRoles, error: currentRoleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId);
    if (currentRoleError) throw currentRoleError;

    const targetIsAdmin = currentRoles?.some((item) => item.role === "admin") ?? false;
    if (data.userId === context.userId && targetIsAdmin && data.role !== "admin") {
      throw new Error("You cannot remove your own super admin role.");
    }
    if (targetIsAdmin && (data.role !== "admin" || !data.active)) {
      const { data: adminRoles, error: adminRolesError } = await supabaseAdmin
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");
      if (adminRolesError) throw adminRolesError;
      const adminIds = (adminRoles ?? []).map((item) => item.user_id);
      const { data: activeAdmins, error: activeAdminError } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .in("id", adminIds)
        .eq("active", true);
      if (activeAdminError) throw activeAdminError;
      const targetIsActiveAdmin = activeAdmins?.some((profile) => profile.id === data.userId);
      if (targetIsActiveAdmin && activeAdmins.length <= 1) {
        throw new Error("At least one active super admin is required.");
      }
    }

    if (!isAdmin && !currentRoles?.some((item) => item.role === "sales")) {
      throw new Error("Sales managers can only manage sales people.");
    }

    const { data: previousProfile } = await supabaseAdmin
      .from("profiles")
      .select("email, full_name, active")
      .eq("id", data.userId)
      .maybeSingle();

    const { error: insertError } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
    if (insertError) throw insertError;

    const { error: deleteError } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", data.userId)
      .neq("role", data.role);
    if (deleteError) throw deleteError;

    const profileChanges: { active: boolean; full_name?: string } = { active: data.active };
    if (data.fullName !== undefined) profileChanges.full_name = data.fullName;
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update(profileChanges)
      .eq("id", data.userId);
    if (profileError) throw profileError;

    const changes: ActivityChanges = {};
    const previousRole = currentRoles?.map((item) => item.role).join(", ") || null;
    if (previousRole !== data.role) changes.role = { old: previousRole, new: data.role };
    if (previousProfile && previousProfile.active !== data.active) {
      changes.active = { old: previousProfile.active, new: data.active };
    }
    if (data.fullName !== undefined && previousProfile?.full_name !== data.fullName) {
      changes.full_name = { old: previousProfile?.full_name ?? null, new: data.fullName };
    }
    if (Object.keys(changes).length > 0) {
      await recordActivity({
        actorId: context.userId,
        action: "update",
        tableName: "team",
        recordId: data.userId,
        recordLabel:
          previousProfile?.full_name || previousProfile?.email || data.fullName || data.userId,
        changes,
      });
    }

    return { ok: true };
  });

const resendInviteSchema = z.object({ userId: z.string().uuid() });

/**
 * Sends a fresh invitation code to an existing member. Unlike the public sign-in
 * request, it reports the real delivery error to the administrator.
 */
export const resendTeamInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => resendInviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const roles = await requesterRole(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profile, error: profileError }, { data: targetRoles, error: roleError }] =
      await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("email, full_name, active")
          .eq("id", data.userId)
          .maybeSingle(),
        supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId),
      ]);
    if (profileError || roleError) throw profileError ?? roleError;
    const targetIsSales = targetRoles?.some((item) => item.role === "sales") ?? false;
    if (!roles.includes("admin") && !(roles.includes("sales_manager") && targetIsSales)) {
      throw new Error("You do not have permission to invite this member.");
    }
    if (!profile?.email) throw new Error("This member has no email address.");
    if (!profile.active) throw new Error("Activate this member before sending an invite.");

    const { sendAuthEmailForExistingUser } = await import("@/lib/auth-email.server");
    const delivery = await sendAuthEmailForExistingUser(
      profile.email,
      "invite",
      profile.full_name ?? "",
    );
    if (!delivery.sent) {
      throw new Error(
        delivery.reason === "rate_limit"
          ? "An invitation was sent less than a minute ago. Please wait before resending."
          : "This member is not active.",
      );
    }
    return { ok: true, email: profile.email };
  });

const ownProfileSchema = z.object({ fullName: z.string().trim().min(2).max(120) });

/** Lets any signed-in team member change their own display name. */
export const updateOwnProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => ownProfileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: previous } = await supabaseAdmin
      .from("profiles")
      .select("full_name, email")
      .eq("id", context.userId)
      .maybeSingle();
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ full_name: data.fullName })
      .eq("id", context.userId);
    if (error) throw error;
    await supabaseAdmin.auth.admin
      .updateUserById(context.userId, { user_metadata: { full_name: data.fullName } })
      .catch(() => undefined);
    if ((previous?.full_name ?? "") !== data.fullName) {
      await recordActivity({
        actorId: context.userId,
        action: "update",
        tableName: "team",
        recordId: context.userId,
        recordLabel: previous?.email || data.fullName,
        changes: { full_name: { old: previous?.full_name ?? null, new: data.fullName } },
      });
    }
    return { ok: true };
  });

/** Records a self-service password change (the password itself never leaves Supabase). */
export const recordPasswordChange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("email, full_name")
      .eq("id", context.userId)
      .maybeSingle();
    await recordActivity({
      actorId: context.userId,
      action: "update",
      tableName: "team",
      recordId: context.userId,
      recordLabel: profile?.full_name || profile?.email || context.userId,
      changes: { password: { old: "••••", new: "changed" } },
    });
    return { ok: true };
  });

async function requireAdmin(userId: string) {
  const roles = await requesterRole(userId);
  if (!roles.includes("admin")) throw new Error("Only a super admin can manage email delivery.");
}

/** Brevo health for the admin dashboard: configured, key valid, verified sender. */
export const getEmailStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.userId);
    const { getEmailServiceStatus } = await import("@/lib/brevo.server");
    return getEmailServiceStatus();
  });

/** Sends a test email to the signed-in administrator's own address. */
export const sendTestEmailToSelf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("email, full_name")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.email) throw new Error("Your profile has no email address.");
    const { sendTestEmail } = await import("@/lib/auth-email.server");
    const result = await sendTestEmail(profile.email, profile.full_name ?? "");
    return { ok: true, to: profile.email, sender: result.sender };
  });
