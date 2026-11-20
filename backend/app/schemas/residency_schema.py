from pydantic import BaseModel, Field


class DataResidencyOut(BaseModel):
    region: str = Field(min_length=2, max_length=50)
    configured: bool
    enforcement: str
    policyStatus: str = Field(pattern=r"^(unapproved|approved|exception)$")
