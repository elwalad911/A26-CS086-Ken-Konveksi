import {
  Shirt, Palette, Users, ShieldCheck, Upload, PencilLine, CreditCard, Scissors, Truck,
  MapPin, Phone, Mail, Clock,
} from 'lucide-react'

const ICONS = { Shirt, Palette, Users, ShieldCheck, Upload, PencilLine, CreditCard, Scissors, Truck, MapPin, Phone, Mail, Clock }

export default function Icon({ name, ...props }) {
  const Cmp = ICONS[name]
  return Cmp ? <Cmp {...props} /> : null
}
