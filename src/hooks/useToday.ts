import { useEffect, useState } from 'react';
import { localDate } from '../store/progress';
export function useToday() {
  const [date, setDate] = useState(localDate);
  useEffect(() => {
    const timer = setInterval(() => setDate(localDate()), 15000);
    return () => clearInterval(timer);
  }, []);
  return date;
}
