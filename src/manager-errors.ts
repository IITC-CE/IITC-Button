// Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE
import type { ManagePluginResult } from "lib-iitc-manager";
import { t } from "@/i18n";

// A fetch error of a check or a download, or a plugin missing from the catalog
type ManagerError = Extract<ManagePluginResult, { ok: false }>["error"];

/** Text for a lib-iitc-manager error; none (a check that threw) reads as a network error */
export function managerErrorText(error?: ManagerError): string {
  switch (error?.kind) {
    case "http":
      return t("serverError", String(error.status ?? ""));
    case "invalid":
      return t("serverInvalidResponse");
    case "not-in-catalog":
      return t("pluginNotInCatalog");
    default:
      return t("serverNotAvailable");
  }
}
