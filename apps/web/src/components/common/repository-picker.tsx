import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { Select } from "@/components/ui/select";
import type { Repository } from "@/types";

export function RepositoryPicker({
  value,
  onChange,
  includeAll = false,
}: {
  value: string;
  onChange: (value: string) => void;
  includeAll?: boolean;
}) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ["repositories"],
    queryFn: () => api<{ items: Repository[] }>("/repositories"),
    retry: false,
  });
  return (
    <Select value={value} onChange={(event) => onChange(event.target.value)} aria-label={t("repositories.title")}>
      {includeAll && <option value="">{t("common.all")}</option>}
      {(data?.items ?? []).map((repository) => (
        <option key={repository.full_name} value={repository.full_name}>
          {repository.full_name}
        </option>
      ))}
    </Select>
  );
}
