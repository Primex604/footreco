import { useEffect } from 'react';
import { useLayoutVisibility } from './contexts/layoutContext';

interface SplitViewProps {
  left: React.ReactNode;
  right: React.ReactNode;
}

function Container({ left, right }: SplitViewProps) {
  const { setSides } = useLayoutVisibility()

  useEffect(() => {
    setSides({ left, right });
  }, [left, right, setSides]);

  return null; // Renders absolutely nothing in the DOM tree
}

export default Container;