from app.services.reports import report_to_csv, report_to_pdf


def test_csv_export_contains_source_and_period_metadata() -> None:
    content = report_to_csv(
        {
            "report_type": "repository_overview",
            "repository": "owner/repo",
            "generated_at": "2026-01-01T00:00:00Z",
            "data_source": "GitHub REST API",
            "summary": {"total": 2},
        }
    ).decode("utf-8-sig")
    assert "GitHub REST API" in content
    assert "owner/repo" in content
    assert "total" in content


def test_pdf_export_is_valid_pdf_header() -> None:
    content = report_to_pdf(
        {
            "title": "Repository overview",
            "repository": "owner/repo",
            "generated_at": "2026-01-01T00:00:00Z",
            "summary": {"stars": 10},
        }
    )
    assert content.startswith(b"%PDF")
    assert len(content) > 500
