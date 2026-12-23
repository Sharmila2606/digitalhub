"use client";

import { useEffect, useState } from "react";
import { ResourceManager } from "@/features/resources";

export default function SubscriptionsPage() {
  const [initialCreate, setInitialCreate] = useState(false);
  useEffect(() => {
    setInitialCreate(new URLSearchParams(window.location.search).get("action") === "create");
  }, []);
  return <ResourceManager kind="subscription" initialCreate={initialCreate} />;
}
