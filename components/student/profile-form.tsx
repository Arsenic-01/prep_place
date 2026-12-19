"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Save, User, Mail, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateStudentProfile } from "@/actions/profile.actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Student = {
  id: number;
  email: string;
  name: string;
  branchId: number;
  graduationYear: number;
  cgpa: string | null;
  tenthPct: string | null;
  twelfthPct: string | null;
  backlogs: number;
};

type Branch = {
  id: number;
  name: string;
};

// FIX 2: Replaced z.coerce.number() with a union to perfectly satisfy React Hook Form's types
const profileFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  branchId: z.string().min(1, "Please select a branch."),
  graduationYear: z
    .union([z.string(), z.number()])
    .refine((val) => Number(val) >= 2020 && Number(val) <= 2030, {
      message: "Year must be between 2020 and 2030.",
    }),
  cgpa: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 10),
      { message: "CGPA must be between 0 and 10." },
    ),
  tenthPct: z
    .string()
    .optional()
    .refine(
      (v) =>
        !v || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100),
      { message: "10th percentage must be between 0 and 100." },
    ),
  twelfthPct: z
    .string()
    .optional()
    .refine(
      (v) =>
        !v || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100),
      { message: "12th percentage must be between 0 and 100." },
    ),
  backlogs: z
    .union([z.string(), z.number()])
    .refine((val) => Number(val) >= 0, {
      message: "Backlogs cannot be negative.",
    }),
});

export function ProfileForm({
  student,
  branches,
}: {
  student: Student;
  branches: Branch[];
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: student.name || "",
      branchId: student.branchId ? String(student.branchId) : "",
      graduationYear: student.graduationYear || new Date().getFullYear(),
      cgpa: student.cgpa || "",
      tenthPct: student.tenthPct || "",
      twelfthPct: student.twelfthPct || "",
      backlogs: student.backlogs || 0,
    },
  });

  async function onSubmit(values: z.infer<typeof profileFormSchema>) {
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", values.name);
      formData.append("branchId", values.branchId);
      formData.append("graduationYear", String(values.graduationYear));
      if (values.cgpa) formData.append("cgpa", values.cgpa);
      if (values.tenthPct) formData.append("tenthPct", values.tenthPct);
      if (values.twelfthPct) formData.append("twelfthPct", values.twelfthPct);
      formData.append("backlogs", String(values.backlogs));

      const result = await updateStudentProfile(formData);

      if (result.success) {
        toast.success("Profile updated successfully!");
        form.reset(values);
      } else {
        toast.error(
          result.error || "Failed to update profile. Please try again.",
        );
      }
    } catch (error) {
      console.error("Form submission error:", error);
      toast.error("Failed to update profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card
      className="surface-elevated rounded-2xl w-full"
      suppressHydrationWarning
    >
      <CardHeader className="pb-4 px-4 pt-5 md:p-6">
        <div className="flex flex-col md:flex-row items-start gap-4 md:items-center justify-between">
          <div className="flex flex-col space-y-2 sm:space-y-1">
            <CardTitle className="text-2xl tracking-tighter font-bold flex items-center gap-2">
              <User className="h-6 w-6 text-primary" />
              Academic Profile
            </CardTitle>
            <CardDescription className="text-sm">
              Keep your details up to date to ensure accurate job eligibility
              tracking.
            </CardDescription>
          </div>

          <div className="flex items-center justify-center gap-2 bg-muted/50 px-3 py-2 rounded-lg border">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-medium">
              {student.email}
            </span>
          </div>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-6 p-4 md:p-6">
        <form id="profile-form" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-name">Full Name</FieldLabel>
                    <Input
                      {...field}
                      id="profile-name"
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                      placeholder="Enter your full name"
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="branchId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-branch">Branch</FieldLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger
                        id="profile-branch"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select your branch">
                          {field.value
                            ? branches.find((b) => String(b.id) === field.value)
                                ?.name
                            : "Select your branch"}
                        </SelectValue>
                      </SelectTrigger>

                      <SelectContent>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={String(branch.id)}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="graduationYear"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-grad-year">
                      Graduation Year
                    </FieldLabel>
                    <Input
                      {...field}
                      id="profile-grad-year"
                      type="number"
                      placeholder="e.g., 2025"
                      disabled={isSubmitting}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="backlogs"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-backlogs">
                      Active Backlogs
                    </FieldLabel>
                    <Input
                      {...field}
                      id="profile-backlogs"
                      type="number"
                      min="0"
                      disabled={isSubmitting}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>
                      Number of current uncleared subjects.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="cgpa"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-cgpa">
                      CGPA (Out of 10.0)
                    </FieldLabel>
                    <Input
                      {...field}
                      id="profile-cgpa"
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      placeholder="e.g. 8.5"
                      disabled={isSubmitting}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Controller
                name="tenthPct"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-tenth">
                      10th Percentage
                    </FieldLabel>
                    <Input
                      {...field}
                      id="profile-tenth"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="e.g. 90.5"
                      disabled={isSubmitting}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="twelfthPct"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-twelfth">
                      12th / Diploma Percentage
                    </FieldLabel>
                    <Input
                      {...field}
                      id="profile-twelfth"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="e.g. 85.0"
                      disabled={isSubmitting}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
        </form>
      </CardContent>
      <Separator />
      <CardFooter className="px-4 py-4 md:px-6 md:py-4 flex justify-end">
        <Button
          type="submit"
          form="profile-form"
          disabled={isSubmitting || !form.formState.isDirty}
          className="min-w-[150px]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" /> Save Changes
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
