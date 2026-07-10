from dataclasses import dataclass


@dataclass
class CountryConfig:
    country_code: str
    country_name: str
    road_types: dict[str, dict]  # keys are road type codes, values are {"label": str, "authority_name": str, "authority_dept": str}
    monsoon_months: list[int]
    currency_symbol: str
    currency_name: str
    fund_sources: list[str]

COUNTRY_CONFIGS: dict[str, CountryConfig] = {
    "IN": CountryConfig(
        country_code="IN",
        country_name="India",
        road_types={
            "NH": {"label": "National Highway", "authority_name": "NHAI Project Director", "authority_dept": "National Highways Authority of India"},
            "SH": {"label": "State Highway", "authority_name": "Chief Engineer, PWD", "authority_dept": "Public Works Department (State)"},
            "MDR": {"label": "Major District Road", "authority_name": "Executive Engineer, PWD", "authority_dept": "Public Works Department (District)"},
            "ODR": {"label": "Other District Road", "authority_name": "Executive Engineer, Rural Roads", "authority_dept": "PMGSY / Rural Development Dept"},
            "VR": {"label": "Village Road", "authority_name": "Block Development Officer", "authority_dept": "Panchayati Raj Department"},
            "URBAN": {"label": "Urban/Municipal Road", "authority_name": "Executive Engineer, Municipal Corporation", "authority_dept": "Municipal Corporation"}
        },
        monsoon_months=[6, 7, 8, 9, 10],
        currency_symbol="₹",
        currency_name="INR",
        fund_sources=["PWD State Fund", "PMGSY", "Smart City", "NHAI"]
    ),
    "KE": CountryConfig(
        country_code="KE",
        country_name="Kenya",
        road_types={
            "A": {"label": "Class A National Road", "authority_name": "Kenya National Highways Authority Director", "authority_dept": "KeNHA"},
            "B": {"label": "Class B Regional Road", "authority_name": "Kenya Urban Roads Authority Director", "authority_dept": "KURA"},
            "C": {"label": "Class C District Road", "authority_name": "County Roads Engineer", "authority_dept": "County Government Roads Dept"},
            "D": {"label": "Class D Rural Road", "authority_name": "Rural Roads Authority Director", "authority_dept": "KeRRA"}
        },
        monsoon_months=[3, 4, 5, 10, 11],
        currency_symbol="KSh",
        currency_name="KES",
        fund_sources=["National Roads Fund", "County Revenue", "World Bank Roads Project"]
    ),
    "BR": CountryConfig(
        country_code="BR",
        country_name="Brazil",
        road_types={
            "federal": {"label": "Rodovia Federal", "authority_name": "Diretor Regional DNIT", "authority_dept": "DNIT — Departamento Nacional de Infraestrutura de Transportes"},
            "estadual": {"label": "Rodovia Estadual", "authority_name": "Diretor DER Estadual", "authority_dept": "DER — Departamento de Estradas de Rodagem"},
            "municipal": {"label": "Via Municipal", "authority_name": "Secretário de Obras", "authority_dept": "Secretaria Municipal de Obras"}
        },
        monsoon_months=[11, 12, 1, 2, 3],
        currency_symbol="R$",
        currency_name="BRL",
        fund_sources=["PAC Federal", "OGU Orçamento Geral", "BNDES", "Recursos Estaduais"]
    )
}

def get_country_config(country_code: str) -> CountryConfig:
    return COUNTRY_CONFIGS.get(country_code.upper(), COUNTRY_CONFIGS["IN"])
