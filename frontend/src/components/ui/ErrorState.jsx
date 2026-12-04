import Button from "./Button";
import EmptyState from "./EmptyState";

export default function ErrorState({
  description = "We couldn’t complete your request. Please try again.",
  icon,
  onRetry,
  retryLabel = "Try again",
  title = "Something went wrong",
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      icon={icon}
      action={onRetry && <Button onClick={onRetry}>{retryLabel}</Button>}
    />
  );
}
