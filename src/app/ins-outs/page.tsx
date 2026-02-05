"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { SignedImage } from "../../components/photos/SignedImage";
import { useActiveShow } from "../../components/shows/ActiveShowProvider";
import { supabaseClient } from "../../lib/supabase/client";
import RequireAuth from "../../components/RequireAuth";

type Kit = {
  id: string;
  name: string;
};

type Item = {
  id: string;
  name: string;
  photo_path: string | null;
  kit_id: string | null;
  kit?: Kit | null;
};

type Movement = {
  id: string;
  type: string;
  from_location: string | null;
  to_location: string | null;
  notes: string | null;
  created_at: string;
  created_by?: string | null;
  item?: Item | null;
};

const MOVEMENT_TYPES = [
  { value: "all", label: "All types" },
  { value: "IN", label: "Check In" },
  { value: "OUT", label: "Check Out" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "RETURN", label: "Return to Rental" },
  { value: "DAMAGE", label: "Damage/Repair" },
  { value: "MISSING", label: "Missing" },
];

const DATE_RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const resolveMovementLabel = (type: string) =>
  MOVEMENT_TYPES.find((entry) => entry.value === type)?.label ?? type;

const formatTimestamp = (value: string) => new Date(value).toLocaleString();

function InsOutsPageContent() {
  const { activeShowId } = useActiveShow();
  const router = useRouter();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [movementType, setMovementType] = useState("all");
  const [kitFilter, setKitFilter] = useState("all");
  const [dateRange, setDateRange] = useState("7");
  const [searchTerm, setSearchTerm] = useState("");

  const kitOptions = useMemo(
    () => [
      { id: "all", name: "All kits" },
      { id: "unassigned", name: "Unassigned" },
      ...kits,
    ],
    [kits],
  );

  useEffect(() => {
    let isActive = true;

    const loadKits = async () => {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        if (isActive) {
          router.replace("/login");
        }
        return;
      }

      if (!activeShowId) {
        if (isActive) {
          setKits([]);
        }
        return;
      }

      const { data, error } = await supabaseClient
        .from("kits")
        .select("id, name")
        .eq("show_id", activeShowId)
        .order("created_at", { ascending: true });

      if (!isActive) {
        return;
      }

      if (error) {
        setKits([]);
        return;
      }

      setKits((data as Kit[]) ?? []);
    };

    void loadKits();

    return () => {
      isActive = false;
    };
  }, [activeShowId, router]);

  useEffect(() => {
    let isActive = true;

    const loadMovements = async () => {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        if (isActive) {
          router.replace("/login");
        }
        return;
      }

      if (!activeShowId) {
        if (isActive) {
          setMovements([]);
          setStatus("ready");
        }
        return;
      }

      setStatus("loading");

      let query = supabaseClient
        .from("movements")
        .select(
          "*, item:items(id, name, photo_path, kit_id, show_id, kit:kits(id, name))",
        )
        .eq("item.show_id", activeShowId)
        .order("created_at", { ascending: false });

      if (movementType !== "all") {
        query = query.eq("type", movementType);
      }

      if (kitFilter === "unassigned") {
        query = query.is("item.kit_id", null);
      } else if (kitFilter !== "all") {
        query = query.eq("item.kit_id", kitFilter);
      }

      const trimmedSearch = searchTerm.trim();
      if (trimmedSearch.length > 0) {
        query = query.ilike("item.name", `%${trimmedSearch}%`);
      }

      if (dateRange !== "all") {
        const days = Number.parseInt(dateRange, 10);
        if (Number.isFinite(days)) {
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - days);
          query = query.gte("created_at", cutoff.toISOString());
        }
      }

      const { data, error } = await query;

      if (!isActive) {
        return;
      }

      if (error) {
        setStatus("error");
        return;
      }

      setMovements((data as Movement[]) ?? []);
      setStatus("ready");
    };

    void loadMovements();

    return () => {
      isActive = false;
    };
  }, [activeShowId, dateRange, kitFilter, movementType, router, searchTerm]);

  if (status === "error") {
    return (
      <section className="card">
        <h1>Ins &amp; Outs</h1>
        <p>Unable to load movement activity right now.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h1>Ins &amp; Outs</h1>
      <p className="text-sm text-gray-600">
        Movement log scoped to the active show.
      </p>

      {!activeShowId ? (
        <p className="mt-4">Select a show to review item movements.</p>
      ) : (
        <>
          <div className="mt-4 grid gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Movement type
              <select
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                value={movementType}
                onChange={(event) => setMovementType(event.target.value)}
              >
                {MOVEMENT_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Kit
              <select
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                value={kitFilter}
                onChange={(event) => setKitFilter(event.target.value)}
              >
                {kitOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Date range
              <select
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                value={dateRange}
                onChange={(event) => setDateRange(event.target.value)}
              >
                {DATE_RANGES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Search item
              <input
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by item name"
              />
            </label>
          </div>

          <div className="mt-6 space-y-4">
            {status === "loading" ? (
              <p className="text-sm text-gray-500">Loading movements…</p>
            ) : null}

            {status === "ready" && movements.length === 0 ? (
              <p className="text-sm text-gray-500">
                No movements match the filters.
              </p>
            ) : null}

            {movements.map((movement) => {
              const itemName = movement.item?.name ?? "Unknown item";
              const kitName = movement.item?.kit?.name ?? "Unassigned";
              const fromLocation = movement.from_location?.trim() || "—";
              const toLocation = movement.to_location?.trim() || "—";
              const createdBy = movement.created_by?.trim();

              return (
                <div
                  key={movement.id}
                  className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm md:flex-row md:items-start"
                >
                  <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded bg-gray-100">
                    {movement.item?.photo_path ? (
                      <SignedImage
                        showId={activeShowId}
                        photoPath={movement.item.photo_path}
                        alt={itemName}
                        className="h-16 w-16 object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center text-xs text-gray-500">
                        No photo
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-gray-900">
                        {itemName}
                      </h2>
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                        {resolveMovementLabel(movement.type)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600">
                      <span className="font-medium text-gray-700">Kit:</span>{" "}
                      {kitName}
                    </div>
                    <div className="text-sm text-gray-600">
                      <span className="font-medium text-gray-700">Route:</span>{" "}
                      {fromLocation} → {toLocation}
                    </div>
                    {movement.notes ? (
                      <p className="text-sm text-gray-600">
                        <span className="font-medium text-gray-700">Notes:</span>{" "}
                        {movement.notes}
                      </p>
                    ) : null}
                    <div className="text-xs text-gray-500">
                      <span>{formatTimestamp(movement.created_at)}</span>
                      {createdBy ? (
                        <span className="ml-2">· {createdBy}</span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default function InsOutsPage() {
  return (
    <RequireAuth>
      <InsOutsPageContent />
    </RequireAuth>
  );
}
