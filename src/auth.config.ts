import type { NextAuthConfig } from 'next-auth';

/** DB 없이 동작하는 공통 설정 (proxy에서도 사용) */
export const authConfig = {
  pages: { signIn: '/login' },
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 30 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      if (path === '/login') return true;
      if (!auth?.user) return false; // → /login 으로 이동
      if (path.startsWith('/admin') && auth.user.role !== 'admin') {
        return Response.redirect(new URL('/', request.nextUrl));
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as 'user' | 'admin';
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
