import pytest

from app.services.blockchain import kwh_to_units, units_to_kwh


@pytest.mark.parametrize("kwh", [0, 1, 0.5, 12.345678])
def test_kwh_units_roundtrip(kwh):
    units = kwh_to_units(kwh)
    assert units_to_kwh(units) == pytest.approx(kwh, rel=1e-9)


def test_kwh_to_units_rejects_negative():
    with pytest.raises(ValueError):
        kwh_to_units(-1)
