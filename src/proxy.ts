import NextAuth from 'next-auth';
import { authConfig } from './auth.config';

const { auth } = NextAuth(authConfig);

// 로그인 여부·관리자 권한 확인은 authConfig.callbacks.authorized 에서 처리한다.
export default auth;

export const config = {
  // 정적 파일·이미지·인증 API는 제외하고 모든 경로에 로그인 확인
  matcher: ['/((?!api/auth|_next/static|_next/image|original/|uploads/|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico)$).*)'],
};
