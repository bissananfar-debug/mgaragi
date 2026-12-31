import { Link } from '@tanstack/react-router';
import { Heart, Home, LayoutGrid, ShoppingCart, Store, User } from 'lucide-react';
import { useRole } from '@/hooks/use-role';
import { useStore } from '@/lib/store';

/** Thumb-reach navigation on phones; the header icons take over from the md breakpoint. */
export function MobileNav() {
  const { lang, cart } = useStore();
  const { user, showSeller } = useRole();
  const ar = lang === 'ar';
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const item = 'relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold text-muted-foreground transition active:scale-90 aria-[current=page]:text-primary [&>svg]:box-content [&>svg]:rounded-full [&>svg]:px-3 [&>svg]:py-0.5 [&>span>svg]:box-content [&>span>svg]:rounded-full [&>span>svg]:px-3 [&>span>svg]:py-0.5 aria-[current=page]:[&>svg]:bg-secondary aria-[current=page]:[&>span>svg]:bg-secondary';
  return (
    <nav aria-label={ar ? 'التنقل' : 'Navigation'} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_12px_rgb(0_0_0/0.08)] print:hidden md:hidden">
      <Link to="/" activeOptions={{ exact: true }} className={item}><Home className="size-6" />{ar ? 'الرئيسية' : 'Accueil'}</Link>
      <Link to="/catalog" search={{}} activeOptions={{ includeSearch: false }} className={item}><LayoutGrid className="size-6" />{ar ? 'القطع' : 'Pièces'}</Link>
      {showSeller
        ? <Link to="/vendor" className={item}><Store className="size-6" />{ar ? 'متجري' : 'Vendre'}</Link>
        : <Link to="/favorites" className={item}><Heart className="size-6" />{ar ? 'المفضلة' : 'Favoris'}</Link>}
      <Link to="/cart" className={item}>
        <span className="relative"><ShoppingCart className="size-6" />{count > 0 && <span className="absolute -end-3 -top-1.5 rounded-full bg-accent px-1.5 text-[10px] text-accent-foreground">{count}</span>}</span>
        {ar ? 'السلة' : 'Panier'}
      </Link>
      <Link to={user ? '/account' : '/auth'} className={item}><User className="size-6" />{user ? (ar ? 'حسابي' : 'Compte') : (ar ? 'الدخول' : 'Connexion')}</Link>
    </nav>
  );
}
