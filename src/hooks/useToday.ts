import { useEffect, useState } from 'react';
import { localDate } from '../store/progress';
import { brand } from '../seo/config';
export function useToday() {
  const [date, setDate] = useState<string>(brand.reviewed);
  useEffect(() => {
    setDate(localDate());
    const timer = setInterval(() => setDate(localDate()), 15000);
    return () => clearInterval(timer);
  }, []);
  return date;
}
