from fastapi import APIRouter, status

from ..dependencies import CurrentUserDep, SessionDep
from ..schemas import AuthResponse, LoginRequest, SignupRequest, UserRead
from ..services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/signup",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup(payload: SignupRequest, session: SessionDep) -> AuthResponse:
    return auth_service.signup_user(session, payload)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, session: SessionDep) -> AuthResponse:
    return auth_service.authenticate_user(session, payload)


@router.get("/me", response_model=UserRead)
def get_me(current_user: CurrentUserDep) -> UserRead:
    assert current_user.id is not None
    return UserRead(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        role=current_user.role,
    )
