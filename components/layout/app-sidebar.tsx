"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  LogOut,
  Settings,
  Briefcase,
  FileText,
  LayoutDashboard,
  Users,
  Building,
  BookOpen,
  ChevronUp,
  User,
  Calendar,
  BarChart3,
  MessageSquareText,
  Shield,
  Database,
  Compass,
} from "lucide-react";

import { createClient } from "@/utils/supabase/client";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const roleConfig = {
  student: [
    {
      group: "Dashboard",
      items: [
        { title: "Overview", url: "/dashboard/student", icon: LayoutDashboard },
        { title: "My Profile", url: "/dashboard/student/profile", icon: User },
      ],
    },
    {
      group: "Placement",
      items: [
        {
          title: "Browse Jobs",
          url: "/dashboard/student/jobs",
          icon: Briefcase,
        },
        {
          title: "My Applications",
          url: "/dashboard/student/applications",
          icon: FileText,
        },
        {
          title: "Learning Roadmap",
          url: "/dashboard/student/roadmap",
          icon: Compass,
        },
        {
          title: "Study Plan",
          url: "/dashboard/student/prep",
          icon: BookOpen,
        },
        {
          title: "Question Bank",
          url: "/dashboard/student/experiences",
          icon: MessageSquareText,
        },
      ],
    },
  ],
  placement_admin: [
    {
      group: "Dashboard",
      items: [
        { title: "Overview", url: "/dashboard/admin", icon: LayoutDashboard },
      ],
    },
    {
      group: "Management",
      items: [
        { title: "Students", url: "/dashboard/admin/students", icon: Users },
        {
          title: "Companies",
          url: "/dashboard/admin/companies",
          icon: Building,
        },
        {
          title: "Jobs & Approvals",
          url: "/dashboard/admin/jobs",
          icon: Briefcase,
        },
        {
          title: "Analytics & Cohorts",
          url: "/dashboard/admin/analytics",
          icon: BarChart3,
        },
      ],
    },
  ],
  super_admin: [
    {
      group: "Superuser",
      items: [
        {
          title: "Overview",
          url: "/dashboard/superadmin",
          icon: LayoutDashboard,
        },
        {
          title: "Users & Students",
          url: "/dashboard/superadmin/users",
          icon: Users,
        },
        {
          title: "Jobs & Companies",
          url: "/dashboard/superadmin/jobs",
          icon: Briefcase,
        },
        {
          title: "Master Data",
          url: "/dashboard/superadmin/data",
          icon: Database,
        },
      ],
    },
    {
      group: "Oversight",
      items: [
        {
          title: "TPO Approvals",
          url: "/dashboard/admin/jobs",
          icon: Shield,
        },
        {
          title: "Analytics",
          url: "/dashboard/admin/analytics",
          icon: BarChart3,
        },
      ],
    },
  ],
  recruiter: [
    {
      group: "Dashboard",
      items: [
        {
          title: "Overview",
          url: "/dashboard/recruiter",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      group: "Recruitment",
      items: [
        {
          title: "Post a Job",
          url: "/dashboard/recruiter/jobs/new",
          icon: FileText,
        },
        { title: "My Jobs", url: "/dashboard/recruiter/jobs", icon: Briefcase },
        {
          title: "Applicants",
          url: "/dashboard/recruiter/applicants",
          icon: Users,
        },
      ],
    },
  ],
};

type UserInfo = {
  email: string;
  name: string;
  role: string;
  prn: string | null;
  joinedAt: Date;
};

export function AppSidebar({ user }: { user: UserInfo }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    router.push("/login");
    router.refresh();
  };

  const groups =
    roleConfig[user.role as keyof typeof roleConfig] || roleConfig.student;

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="pb-3 pt-3">
        <div className="flex items-center gap-2.5 px-1">
          <img
            src="/prepplace-icon.png"
            alt="PrepPlace"
            className="size-8 rounded-lg object-contain shrink-0 group-data-[collapsible=icon]:mx-auto"
          />
          <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-bold text-base tracking-tight">
              PrepPlace
            </span>
            <span className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {user.role.replace("_", " ")} Portal
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="overflow-x-clip">
        {groups.map((group, index) => (
          <React.Fragment key={group.group}>
            <SidebarGroup>
              <SidebarGroupLabel>{group.group}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const isActive = pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={item.title}
                          className="rounded-lg transition-colors data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:font-semibold"
                          render={<Link href={item.url} />}
                        >
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            {index < groups.length - 1 && <Separator className="mx-2 w-auto" />}
          </React.Fragment>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  />
                }
              >
                <Avatar className="h-8 w-8 rounded-lg shrink-0">
                  <AvatarFallback className="rounded-lg bg-primary text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-semibold">{user.name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
                <ChevronUp className="ml-auto size-4 shrink-0 group-data-[collapsible=icon]:hidden" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="end"
                sideOffset={4}
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg shadow-lg"
              >
                <div className="p-2 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarFallback className="rounded-lg">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold capitalize">
                        {user.name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </div>

                <DropdownMenuSeparator />

                <DropdownMenuItem className="gap-2 cursor-default focus:bg-transparent text-muted-foreground">
                  <User className="h-4 w-4" />
                  <span className="font-medium text-foreground">PRN: </span>
                  {user.prn || "N/A"}
                </DropdownMenuItem>

                <DropdownMenuItem className="gap-2 cursor-default focus:bg-transparent text-muted-foreground">
                  <Building className="h-4 w-4" />
                  <span className="font-medium text-foreground">Role: </span>
                  <span className="capitalize">
                    {user.role.replace("_", " ")}
                  </span>
                </DropdownMenuItem>

                <DropdownMenuItem className="gap-2 cursor-default focus:bg-transparent text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium text-foreground">Joined: </span>
                  {new Date(user.joinedAt).toLocaleDateString()}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  render={<Link href="/dashboard/settings" />}
                  className="gap-2 cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                  <span className="font-medium">Account Settings</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleLogout}
                  variant="destructive"
                  className="gap-2 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="font-medium">Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>{" "}
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
