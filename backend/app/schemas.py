from pydantic import BaseModel, ConfigDict, Field, EmailStr

def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(word.capitalize() for word in rest)

class ApiSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

class RegisterRequest(ApiSchema):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6)

class LoginRequest(ApiSchema):
    email: EmailStr
    password: str

class UserResponse(ApiSchema):
    id: int
    full_name: str
    email: EmailStr

class ProductRequest(ApiSchema):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=500)
    unit_price: float = Field(ge=0, le=999999999)
    units_in_stock: int = Field(ge=0, le=1000000)
    category_id: int | None = None

class ProductResponse(ApiSchema):
    id: int
    name: str
    description: str | None
    unit_price: float
    units_in_stock: int
    category_id: int | None
    category_name: str | None

class CategoryRequest(ApiSchema):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)

class CategoryResponse(ApiSchema):
    id: int
    name: str
    description: str | None
