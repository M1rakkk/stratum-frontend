import { Box } from '@mui/material';

type BrandLogoProps = {
  light?: boolean;
  compact?: boolean;
  width?: number | string;
};

export function BrandLogo({ light = false, compact = false, width }: BrandLogoProps) {
  const file = compact ? 'stratum-mark.svg' : light ? 'stratum-logo-light.svg' : 'stratum-logo.svg';
  return (
    <Box
      component="img"
      src={`/brand/${file}`}
      alt="Stratum"
      sx={{ display: 'block', width: width ?? (compact ? 48 : 190), height: 'auto' }}
    />
  );
}
