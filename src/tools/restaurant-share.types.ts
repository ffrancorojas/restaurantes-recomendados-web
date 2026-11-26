import type { RestaurantFormData } from '@contracts';

export type RestaurantShareData = Pick<
  RestaurantFormData,
  'name' | 'locality' | 'dishes' | 'price' | 'type' | 'notes'
> & { recommendedBy: string };
export type ShareRestaurantParams = {
  data: Omit<RestaurantShareData, 'recommendedBy'> & Pick<RestaurantFormData, 'opinion'>;
  senderName: string;
};
