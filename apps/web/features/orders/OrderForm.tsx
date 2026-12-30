"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, FormProvider, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";

import { createOrderSchema } from "@skerp/validators";
import { PERMS } from "@skerp/types";
import type {
  CreateOrderFormInput,
  CreateOrderBody,
  Order,
} from "@skerp/types";
import type { ComboboxOption } from "@skerp/ui/components/combobox";
import { Button } from "@skerp/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@skerp/ui/components/dialog";
import {
  IconUser,
  IconTruck,
  IconPhone,
  IconMapPin,
  IconUserCircle,
  IconMail,
  IconTrash,
  IconUserPlus,
  IconAlertTriangle,
} from "@tabler/icons-react";

import FormSection from "../masters/_shared/fields/FormSection";
import ComboboxField from "../masters/_shared/fields/ComboboxField";
import TextAreaField from "../masters/_shared/fields/TextAreaField";
import getErrorMessage from "../masters/_shared/hooks/useMasterMutation";
import RouteForm from "../masters/routes/routeForm";
import { useCan } from "@/features/auth";

import { orderApi, orderLookups, orderLookupKeys } from "./order.service";

import ItemLinesEditor from "./components/ItemLinesEditor";
import { DatePicker } from "@skerp/ui/components/datepicker";
import IconTextField from "../masters/_shared/fields/IconTextField";
import { useState } from "react";

type Props = {
  mode: "create" | "edit";
  order?: Order;
};

const toOptions = (rows: { id: string; name: string }[]): ComboboxOption[] =>
  rows.map((r) => ({ label: r.name, value: r.id }));

const dateInputValue = (iso?: string | null) =>
  iso ? new Date(iso).toISOString().slice(0, 10) : "";

// Human labels for the validation summary shown above the footer.
const FIELD_LABELS: Record<string, string> = {
  customerId: "Customer (Consignor)",
  consigneeId: "Consignee",
  pickupDate: "Pickup date",
  fromBranchId: "From branch",
  toBranchId: "To branch",
  routeId: "Route",
  customerLocationId: "Saved pickup location",
  pickupAddressOverride: "Pickup address override",
  orderType: "Order type",
  vehicleTypeId: "Vehicle type",
  truckQuantity: "Truck quantity",
  contactPersonName: "Contact person",
  contactMobile: "Mobile number",
  contactEmail: "Email address",
  specialInstructions: "Special instructions",
  items: "Item lines",
  consignments: "Consignment lines",
  goods: "Goods",
  goodsId: "Goods",
  quantity: "Quantity",
  loadingLocationId: "Loading location",
  unloadingLocationId: "Unloading location",
  truckIndex: "Truck",
};

// Singular label used when a key is followed by an array index.
const ARRAY_ITEM_LABELS: Record<string, string> = {
  items: "Item",
  consignments: "Consignment line",
  goods: "Goods",
};

type FlatError = { label: string; message: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const humanLabel = (path: string[]): string => {
  const parts: string[] = [];
  for (let i = 0; i < path.length; i++) {
    const seg = path[i];
    if (seg === undefined || /^\d+$/.test(seg)) continue;
    const next = path[i + 1];
    if (next && /^\d+$/.test(next)) {
      const base = ARRAY_ITEM_LABELS[seg] ?? FIELD_LABELS[seg] ?? seg;
      parts.push(`${base} ${Number(next) + 1}`);
    } else {
      parts.push(FIELD_LABELS[seg] ?? seg);
    }
  }
  return parts.join(" · ");
};

// Walk react-hook-form's nested error tree into a flat list of issues.
const collectErrors = (node: unknown, path: string[] = []): FlatError[] => {
  if (!isRecord(node)) return [];
  const msg = node.message;
  if (typeof msg === "string" && msg.length > 0) {
    return [{ label: humanLabel(path), message: msg }];
  }
  const out: FlatError[] = [];
  for (const key of Object.keys(node)) {
    if (key === "ref" || key === "type" || key === "message") continue;
    out.push(...collectErrors(node[key], [...path, key]));
  }
  return out;
};

export default function OrderForm({ mode, order }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const canCreateRoute = useCan(PERMS.MASTERS.ROUTE.CREATE);
  const [routeFormOpen, setRouteFormOpen] = React.useState(false);
  const [discardOpen, setDiscardOpen] = React.useState(false);
  const [showContactFields, setShowContactFields] = useState(
    Boolean(
      order?.contactPersonName || order?.contactMobile || order?.contactEmail,
    ),
  );
  const [truckSectionEnabled, setTruckSectionEnabled] = React.useState(
    order ? order.orderType === "Truck" : true,
  );
  const [goodsSectionEnabled, setGoodsSectionEnabled] = React.useState(
    Boolean(order && (order.orderType === "Item" || order.items?.length)),
  );

  const customers = useQuery({
    queryKey: orderLookupKeys.customers,
    queryFn: orderLookups.customers,
  });
  const branches = useQuery({
    queryKey: orderLookupKeys.branches,
    queryFn: orderLookups.branches,
  });
  const goods = useQuery({
    queryKey: orderLookupKeys.goods,
    queryFn: orderLookups.goods,
  });
  const vehicleTypes = useQuery({
    queryKey: orderLookupKeys.vehicleTypes,
    queryFn: orderLookups.vehicleTypes,
  });
  const routes = useQuery({
    queryKey: orderLookupKeys.routes,
    queryFn: orderLookups.routes,
  });
  const form = useForm<CreateOrderFormInput, unknown, CreateOrderBody>({
    resolver: zodResolver(createOrderSchema),
    mode: "onTouched",
    shouldUnregister: false,
    defaultValues: order
      ? {
        customerId: order.customerId,
        consigneeId: order.consigneeId ?? undefined,
        fromBranchId: order.fromBranchId,
        toBranchId: order.toBranchId,
        pickupDate: dateInputValue(order.pickupDate),
        customerLocationId: order.customerLocationId ?? undefined,
        pickupAddressOverride: order.pickupAddressOverride ?? undefined,
        specialInstructions: order.specialInstructions ?? undefined,
        orderType: order.orderType,
        routeId: order.routeId ?? undefined,
        truckQuantity: order.truckQuantity ?? undefined,
        vehicleTypeId: order.vehicleTypeId ?? undefined,
        contactPersonName: order.contactPersonName ?? undefined,
        contactMobile: order.contactMobile ?? undefined,
        contactEmail: order.contactEmail ?? undefined,
        items:
          order.items?.map((i) => ({
            goodsId: i.goodsId,
            quantity: i.quantity,
          })) ?? [],
        consignments:
          order.consignments?.map((c) => ({
            truckIndex: c.truckIndex,
            loadingLocationId: c.loadingLocationId ?? undefined,
            unloadingLocationId: c.unloadingLocationId ?? undefined,
            totalWeight:
              c.totalWeight != null ? Number(c.totalWeight) : undefined,
            totalWeightUnit: c.unit ?? undefined,
            goods:
              c.goods && c.goods.length
                ? c.goods.map((g) => ({
                  goodsId: g.goodsId,
                  quantity: g.quantity,
                }))
                : [],
          })) ?? [],
      }
      : {
        orderType: "Truck",
        truckQuantity: 1,
        items: [],
        consignments: [],
      },
  });

  const orderType = form.watch("orderType");
  const customerId = form.watch("customerId");
  const items = form.watch("items");
  const truckQuantity = form.watch("truckQuantity");

  const locations = useQuery({
    queryKey: orderLookupKeys.customerLocations(customerId ?? ""),
    queryFn: () => orderApi.customerLocations(customerId as string),
    enabled: Boolean(customerId),
  });

  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    form.setValue("orderType", truckSectionEnabled ? "Truck" : "Item", {
      shouldDirty: true,
    });
  }, [truckSectionEnabled, form]);

  const onSubmit = async (values: CreateOrderBody) => {
    setSubmitting(true);
    const submittedValues = {
      ...values,
      items: goodsSectionEnabled ? values.items : [],
    };

    try {
      if (mode === "edit" && order) {
        await orderApi.update(order.id, {
          ...submittedValues,
          version: order.version,
        });
        toast.success(
          order.status === "Rejected" || order.status === "Confirmed"
            ? "Order updated and sent for approval"
            : "Order updated",
        );
        router.push(`/orders/${encodeURIComponent(order.orderNumber)}`);
      } else {
        const created = await orderApi.create(submittedValues);
        toast.success(
          `Order ${created.orderNumber} created and sent for approval`,
        );
        router.push(`/orders/${encodeURIComponent(created.orderNumber)}`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (form.formState.isDirty) setDiscardOpen(true);
    else router.push("/orders");
  };

  // Live summary shown on the left of the sticky action bar.
  const footerSummary = React.useMemo(() => {
    if (orderType === "Truck") {
      const trucks = Math.max(0, Number(truckQuantity) || 0);
      if (trucks === 0) return "Set a truck quantity to continue";
      return `${trucks} truck${trucks === 1 ? "" : "s"} booked — add LRs per truck after confirming`;
    }
    const count = items?.length ?? 0;
    return count === 0
      ? "Add an item to continue"
      : `${count} item${count === 1 ? "" : "s"}`;
  }, [orderType, truckQuantity, items]);

  // Flattened validation issues, surfaced above the footer once a save is
  // attempted so the user can see everything they missed at a glance.
  const { errors, submitCount } = form.formState;
  const validationIssues = React.useMemo(() => collectErrors(errors), [errors]);
  const showValidationSummary = submitCount > 0 && validationIssues.length > 0;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mx-auto relative w-full max-w-4xl space-y-5 pb-20"
      >
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            {mode === "edit"
              ? `Edit Order ${order?.orderNumber}`
              : "Create New Order"}
          </h1>

          <p className="mt-1 text-xs text-muted-foreground">
            {mode === "edit"
              ? "Update order details and save changes."
              : "Create a new booking request and submit it for approval."}
          </p>

        </div>

        <div className="grid gap-4">
          <FormSection
            icon={<IconUser size={16} />}
            title="Customer & Route"
            columns={2}
          >
            <ComboboxField
              name="customerId"
              label="Customer (Consignor)"
              required
              options={toOptions(customers.data ?? [])}

            />

            <ComboboxField
              name="consigneeId"
              label="Consignee"
              options={toOptions(customers.data ?? [])}
              emptyText="No customers found"

            />

            <Controller
              control={form.control}
              name="pickupDate"
              render={({ field }) => (
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Pickup date <span className="text-red-600">*</span>
                  </label>

                  <DatePicker
                    selected={
                      field.value
                        ? field.value instanceof Date
                          ? field.value
                          : new Date(field.value)
                        : undefined
                    }
                    onSelect={(date) => field.onChange(date)}
                    disabled={{ before: new Date() }}
                  />

                  {form.formState.errors.pickupDate?.message ? (
                    <p className="text-xs text-red-600">
                      {String(form.formState.errors.pickupDate.message)}
                    </p>
                  ) : null}
                </div>
              )}
            />

            <ComboboxField
              name="fromBranchId"
              label="From branch"
              required
              options={toOptions(branches.data ?? [])}

            />

            <ComboboxField
              name="toBranchId"
              label="To branch"
              required
              options={toOptions(branches.data ?? [])}

            />
            <ComboboxField
              name="routeId"
              label="Route"
              options={(routes.data ?? []).map((route) => ({
                label: `${route.sourceCity?.name ?? "-"} → ${route.destinationCity?.name ?? "-"}`,
                value: route.id,
              }))}
              emptyText="No routes found"

              actionLabel="+ Add route"
              onAction={
                canCreateRoute
                  ? () => setRouteFormOpen(true)
                  : undefined
              }
            />
            {orderType === "Item" && (
              <>
                <ComboboxField
                  name="customerLocationId"
                  label="Saved pickup location"
                  options={toOptions(
                    (locations.data ?? []).map((l) => ({
                      id: l.id,
                      name: l.name,
                    })),
                  )}
                  emptyText={
                    customerId
                      ? "No saved locations"
                      : "Select a customer first"
                  }
                  disabled={!customerId}
                />

                <IconTextField<CreateOrderFormInput>
                  name="pickupAddressOverride"
                  label="Pickup address override"
                  placeholder="Use only if pickup address is different"
                  icon={<IconMapPin size={16} />}
                />
              </>
            )}
          </FormSection>

          <FormSection
            icon={<IconTruck size={16} />}
            title="Order Details"
            columns={2}
          >
            <div className="col-span-full">
              <div className="inline-flex rounded-lg border bg-muted/40 p-1">
                {([
                  { key: "truck", label: "Truck hire", active: truckSectionEnabled },
                  { key: "goods", label: "Item / Goods", active: goodsSectionEnabled },
                ] as const).map((section) => (
                  <button
                    key={section.key}
                    type="button"
                    aria-pressed={section.active}
                    disabled={section.active && !(
                      section.key === "truck"
                        ? goodsSectionEnabled
                        : truckSectionEnabled
                    )}
                    onClick={() => section.key === "truck"
                      ? setTruckSectionEnabled((enabled) => !enabled)
                      : setGoodsSectionEnabled((enabled) => {
                          if (enabled) {
                            form.setValue("items", [], { shouldDirty: true });
                          }
                          return !enabled;
                        })}
                    className={`rounded-md px-4 py-1.5 text-sm font-medium ${section.active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <IconTruck size={15} className={section.active ? "text-primary" : ""} />
                      {section.label}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Goods quantities apply per truck and are copied to each truck&apos;s LR.
              </p>
            </div>

            {truckSectionEnabled ? (
              <div className="col-span-full space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <ComboboxField
                    name="vehicleTypeId"
                    label="Vehicle type"
                    required
                    options={toOptions((vehicleTypes.data ?? []).map((v) => ({ id: v.id, name: v.name })))}

                  />
                  <IconTextField<CreateOrderFormInput>
                    name="truckQuantity"
                    label="Truck quantity"
                    placeholder="1"
                    type="number"
                    min={1}
                    suffix="trucks"
                    required

                  />
                </div>
                <p className="rounded-md border border-dashed bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
                  Loading and unloading points are entered when you create each truck&apos;s LR.
                </p>
              </div>
            ) : null}

            <ItemLinesEditor
              goodsOptions={toOptions(goods.data ?? [])}
              enabled={goodsSectionEnabled}
            />
          </FormSection>

          <FormSection
            icon={<IconPhone size={16} />}
            title="Contact & Notes"
            columns={2}
          >
            {!showContactFields ? (
              <div className="col-span-full rounded-lg border border-dashed bg-muted/20 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      Additional contact details
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Add a pickup contact person if different from the
                      customer.
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setShowContactFields(true)}
                  >
                    <IconUserPlus size={14} />
                    Add contact
                  </Button>
                </div>
              </div>
            ) : (
              <div className="col-span-full rounded-lg border bg-muted/10 p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Contact details</p>
                    <p className="text-xs text-muted-foreground">
                      Used for pickup and delivery coordination.
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:bg-red-50 hover:text-red-600"
                    onClick={() => {
                      setShowContactFields(false);
                      form.setValue("contactPersonName", "", {
                        shouldDirty: true,
                      });
                      form.setValue("contactMobile", "", { shouldDirty: true });
                      form.setValue("contactEmail", "", { shouldDirty: true });
                    }}
                  >
                    <IconTrash size={14} />
                    Remove
                  </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <IconTextField<CreateOrderFormInput>
                    name="contactPersonName"
                    label="Contact person"
                    placeholder="Enter name"
                    icon={<IconUserCircle size={16} />}
                  />

                  <IconTextField<CreateOrderFormInput>
                    name="contactMobile"
                    label="Mobile number"
                    placeholder="10-digit mobile"
                    prefix="+91"
                    maxLength={10}
                  />

                  <IconTextField<CreateOrderFormInput>
                    name="contactEmail"
                    label="Email address"
                    placeholder="example@company.com"
                    type="email"
                    icon={<IconMail size={16} />}
                  />
                </div>
              </div>
            )}

            <div className="col-span-full">
              <TextAreaField
                name="specialInstructions"
                label="Special instructions"
                placeholder="Any pickup, delivery, billing, or handling notes"
              />
            </div>
          </FormSection>
        </div>

        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="sticky bottom-0 z-20 border-t border-border/70 bg-background/80 py-3 backdrop-blur-md"
        >
          {showValidationSummary ? (
            <div className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
              <div className="flex items-start gap-2">
                <IconAlertTriangle
                  size={16}
                  className="mt-0.5 shrink-0 text-destructive"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-destructive">
                    Please fix {validationIssues.length}{" "}
                    {validationIssues.length === 1 ? "issue" : "issues"} before
                    saving
                  </p>
                  <ul className="space-y-0.5">
                    {validationIssues.map((issue, i) => (
                      <li
                        key={`${issue.label}-${i}`}
                        className="text-xs text-destructive/90"
                      >
                        <span className="font-medium">{issue.label}:</span>{" "}
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{footerSummary}</p>

            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={handleCancel}>
                Cancel
              </Button>

              <Button type="submit" disabled={submitting} className="min-w-28">
                {submitting
                  ? "Saving…"
                  : mode === "edit" && order?.status === "Rejected"
                    ? "Resubmit"
                    : "Save Order"}
              </Button>
            </div>
          </div>
        </motion.div>
      </form>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              You have unsaved changes that will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscardOpen(false)}>
              Keep editing
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => router.push("/orders")}
            >
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RouteForm
        open={routeFormOpen}
        onOpenChange={setRouteFormOpen}
        onSaved={async (route) => {
          await queryClient.invalidateQueries({
            queryKey: orderLookupKeys.routes,
          });
          form.setValue("routeId", route.id, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }}
      />
    </FormProvider>
  );
}
