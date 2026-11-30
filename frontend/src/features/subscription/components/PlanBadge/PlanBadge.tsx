import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSubscription } from '../../hooks/useSubscription';
import { useAuthStore } from '../../../auth/stores/auth.store';
import type { PlanTier } from '../../types/subscription.types';
import './PlanBadge.css';

export interface PlanBadgeProps {
  tier?: PlanTier | string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'pill' | 'header' | 'outline' | 'compact';
  showIcon?: boolean;
  clickable?: boolean;
  showStatus?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export const PlanBadge: React.FC<PlanBadgeProps> = ({
  tier: propTier,
  size = 'xs',
  variant = 'pill',
  showIcon = true,
  clickable = false,
  showStatus = false,
  className = '',
  onClick,
}) => {
  const navigate = useNavigate();
  const { tier: storeTier, subscription } = useSubscription();
  const user = useAuthStore((s) => s.user);

  const rawTier = (propTier || storeTier || 'FREE').toUpperCase();
  const isProvider = user?.role === 'PROVIDER';
  const targetRoute = isProvider ? '/provider/subscription' : '/subscription';

  const getTierConfig = (t: string) => {
    switch (t) {
      case 'PREMIUM':
        return {
          label: 'Premium',
          icon: 'fas fa-crown',
          className: 'tier-premium',
        };
      case 'PLUS':
        return {
          label: 'Plus',
          icon: 'fas fa-star',
          className: 'tier-plus',
        };
      case 'PRO':
        return {
          label: 'Pro',
          icon: 'fas fa-award',
          className: 'tier-pro',
        };
      case 'FREE':
      default:
        return {
          label: 'Free',
          icon: 'fas fa-layer-group',
          className: 'tier-free',
        };
    }
  };

  const config = getTierConfig(rawTier);

  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      onClick(e);
      return;
    }
    if (clickable) {
      e.stopPropagation();
      navigate(targetRoute);
    }
  };

  return (
    <span
      className={`plan-badge size-${size} variant-${variant} ${config.className} ${
        clickable ? 'is-clickable' : ''
      } ${className}`}
      onClick={clickable || onClick ? handleClick : undefined}
      title={
        clickable
          ? `Current Plan: ${config.label}. Click to manage subscription.`
          : `Current Plan: ${config.label}`
      }
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
    >
      {showIcon && <i className={`${config.icon} plan-badge-icon`} />}
      <span className="plan-badge-label">{config.label}</span>
      {showStatus && subscription?.status && subscription.status !== 'FREE' && (
        <span className="plan-badge-status-dot" />
      )}
    </span>
  );
};
