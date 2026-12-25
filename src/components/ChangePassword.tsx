import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function ChangePassword({ ar }: { ar: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <details className="mt-8 border-t pt-4">
      <summary className="cursor-pointer font-bold">{ar ? 'تغيير كلمة السر' : 'Changer le mot de passe'}</summary>
      <form className="mt-3 flex max-w-md flex-wrap gap-2" onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true); setMessage('');
        const { error } = await supabase.auth.updateUser({ password: String(new FormData(form).get('password')) });
        setBusy(false);
        if (!error) form.reset();
        setMessage(error ? (ar ? 'تعذر التغيير. اخرج وادخل من جديد ثم أعد المحاولة.' : 'Échec. Reconnectez-vous puis réessayez.') : (ar ? 'تم تغيير كلمة السر.' : 'Mot de passe modifié.'));
      }}>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" aria-label={ar ? 'كلمة السر الجديدة' : 'Nouveau mot de passe'} placeholder={ar ? 'كلمة السر الجديدة' : 'Nouveau mot de passe'} className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
        <Button disabled={busy}>{ar ? 'حفظ' : 'Enregistrer'}</Button>
      </form>
      {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    </details>
  );
}
