"use client";

import { useEffect, useState } from "react";
import { ResourceManager } from "@/features/resources";

export default function DomainsPage() {
  const [initialCreate, setInitialCreate] = useState(false);
  useEffect(() => {
    setInitialCreate(new URLSearchParams(window.location.search).get("action") === "create");
  }, []);
  return <ResourceManager kind="domain" initialCreate={initialCreate} />;
}
