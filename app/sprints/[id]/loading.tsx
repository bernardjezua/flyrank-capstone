import { Container } from "@/components/container";
import { Loading } from "@/components/empty-state";

export default function SprintLoading() {
  return (
    <Container>
      <Loading label="Loading sprint…" />
    </Container>
  );
}
