import { Badge } from "@/components/ui/badge";
export function AccountStatus({ locked }: { locked: boolean }) {
  return (
    <Badge variant={locked ? "destructive" : "secondary"}>
      {locked ? "Đã khóa" : "Đang hoạt động"}
    </Badge>
  );
}
