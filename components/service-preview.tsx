import type { Services } from "../lib/studio-content";
import { serviceCatalogueUrl, serviceImage } from "../lib/service-catalogue";

export default function ServicePreview({ services }: { services: Services }) {
  return <section className="section services-section service-preview" id="services" aria-labelledby="service-preview-title">
    <div className="wrap">
      <div className="service-preview-heading">
        <div>
          <p className="eyebrow">Production Services</p>
          <h2 id="service-preview-title">What We <em>Make</em></h2>
        </div>
        <a className="button outline" href="/services">View All Services</a>
      </div>
      {services.length > 0 && <div className="service-preview-grid">
        {services.slice(0, 3).map((service, index) => {
          const cover = serviceImage(service.title, service.cover);
          return <article className="service-preview-card" key={index}>
            <a href={serviceCatalogueUrl(service.title)}>
              {cover && <img className={cover.startsWith("/media/brand/") ? "preview-brand-art" : undefined} src={cover} alt="" loading="lazy" decoding="async" />}
              <div className="service-preview-copy">
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </div>
            </a>
          </article>;
        })}
      </div>}
    </div>
  </section>;
}
