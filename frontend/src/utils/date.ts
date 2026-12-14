export function getTimeAgo(date: string | Date): string {
  const now = new Date();
  const past = new Date(date);
  const diffInMs = now.getTime() - past.getTime();

  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);
  const diffInMonths = Math.floor(diffInDays / 30);
  const diffInYears = Math.floor(diffInDays / 365);

  if (diffInYears > 0) {
    return `${diffInYears} ${diffInYears === 1 ? "ano" : "anos"}`;
  }

  if (diffInMonths > 0) {
    return `${diffInMonths} ${diffInMonths === 1 ? "mês" : "meses"}`;
  }

  if (diffInDays > 0) {
    return `${diffInDays} ${diffInDays === 1 ? "dia" : "dias"}`;
  }

  if (diffInHours > 0) {
    return `${diffInHours} ${diffInHours === 1 ? "hora" : "horas"}`;
  }

  if (diffInMinutes > 0) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minuto" : "minutos"}`;
  }

  return `${diffInSeconds} ${diffInSeconds === 1 ? "segundo" : "segundos"}`;
}

export function getTimeAgoWithPrefix(date: string | Date): string {
  const timeAgo = getTimeAgo(date);
  return `há ${timeAgo}`;
}

export function getShortTimeAgo(date: string | Date): string {
  const now = new Date();
  const past = new Date(date);
  const diffInMs = now.getTime() - past.getTime();

  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);
  const diffInMonths = Math.floor(diffInDays / 30);
  const diffInYears = Math.floor(diffInDays / 365);

  if (diffInYears > 0) {
    return `${diffInYears}a`;
  }

  if (diffInMonths > 0) {
    return `${diffInYears}${diffInMonths > 1 ? "m" : "m"}`;
  }

  if (diffInDays > 0) {
    return `${diffInDays}d`;
  }

  if (diffInHours > 0) {
    return `${diffInHours}h`;
  }

  if (diffInMinutes > 0) {
    return `${diffInMinutes}min`;
  }

  return `${diffInSeconds}s`;
}
